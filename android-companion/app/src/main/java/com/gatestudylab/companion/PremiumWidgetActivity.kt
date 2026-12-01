package com.gatestudylab.companion

import android.appwidget.AppWidgetManager
import android.content.Intent
import android.graphics.Matrix
import android.graphics.Typeface
import android.net.Uri
import android.os.Bundle
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.*
import androidx.activity.ComponentActivity
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch

/** Launcher configuration and the accessible, tappable drill-down for a premium widget. */
class PremiumWidgetActivity : ComponentActivity() {
    private var widgetId = AppWidgetManager.INVALID_APPWIDGET_ID
    private lateinit var kind: PremiumKind
    private lateinit var appearance: WidgetAppearance
    private lateinit var body: LinearLayout
    private lateinit var chartView: ImageView
    private lateinit var selectedDetail: TextView
    private lateinit var chart: WidgetChart
    private lateinit var choices: Spinner
    private lateinit var status: TextView
    private var configuring = false
    private var syncing = false

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        widgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        configuring = intent.action == AppWidgetManager.ACTION_APPWIDGET_CONFIGURE
        val result = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
        if (configuring) setResult(RESULT_CANCELED, result)
        val found = PremiumKind.forWidget(this, widgetId)
        if (found == null) {
            finish()
            return
        }
        kind = found
        appearance = PremiumSettings.read(this, widgetId)
        buildScreen()
    }

    override fun onResume() {
        super.onResume()
        if (::kind.isInitialized && ::chartView.isInitialized) refreshPreview()
    }

    private fun label(value: String, size: Float, bold: Boolean = false): TextView {
        return TextView(this).apply {
            text = value
            textSize = size
            setTextColor(getColor(R.color.ink))
            if (bold) setTypeface(typeface, Typeface.BOLD)
            setPadding(dp(2), dp(6), dp(2), dp(6))
            body.addView(this)
        }
    }

    private fun button(value: String, click: () -> Unit): Button = Button(this).apply {
        text = value
        isAllCaps = false
        setOnClickListener { click() }
        body.addView(this)
    }

    private fun spinner(items: List<String>, selected: Int, changed: (Int) -> Unit): Spinner {
        return Spinner(this).apply {
            adapter = ArrayAdapter(this@PremiumWidgetActivity, android.R.layout.simple_spinner_dropdown_item, items)
            setSelection(selected)
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            minimumHeight = dp(44)
            onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
                override fun onNothingSelected(parent: AdapterView<*>?) {}
                override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, itemId: Long) {
                    changed(position)
                }
            }
        }.also { body.addView(it) }
    }

    private fun buildScreen() {
        val scroll = ScrollView(this)
        body = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(18), dp(18), dp(18))
            setBackgroundColor(getColor(R.color.bg))
        }
        scroll.addView(body)
        setContentView(scroll)
        label(kind.title, 24f, true)
        status = label("", 13f)
        label("Preview • tap a chart item or select it below", 14f)

        chartView = ImageView(this).apply {
            scaleType = ImageView.ScaleType.FIT_CENTER
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(if (kind.large) 300 else 180))
            setPadding(dp(8), dp(8), dp(8), dp(8))
            isClickable = true
            setOnClickListener { }
            setOnTouchListener { _, event ->
                if (event.action == MotionEvent.ACTION_UP && ::chart.isInitialized) {
                    val point = floatArrayOf(event.x - paddingLeft, event.y - paddingTop)
                    val inverse = Matrix()
                    if (imageMatrix.invert(inverse)) {
                        inverse.mapPoints(point)
                        val index = chart.hits.indexOfFirst { it.bounds.contains(point[0], point[1]) }
                        if (index >= 0) {
                            choices.setSelection(index)
                            selectedDetail.text = chart.hits[index].detail
                        }
                    }
                    performClick()
                }
                true
            }
        }
        body.addView(chartView)
        choices = Spinner(this)
        choices.minimumHeight = dp(44)
        body.addView(choices, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        selectedDetail = label("", 15f)
        label("Widget appearance", 20f, true)
        label("Theme", 14f)
        spinner(PremiumSettings.themes, PremiumSettings.themes.indexOf(appearance.theme)) {
            appearance = appearance.copy(theme = PremiumSettings.themes[it])
            refreshPreview()
        }
        label("Accent", 14f)
        spinner(PremiumSettings.accents, PremiumSettings.accents.indexOf(appearance.accent)) {
            appearance = appearance.copy(accent = PremiumSettings.accents[it])
            refreshPreview()
        }
        if (kind == PremiumKind.ACTIVITY || kind == PremiumKind.CALENDAR) {
            label("Activity history", 14f)
            spinner(PremiumSettings.ranges.map { "$it days" }, PremiumSettings.ranges.indexOf(appearance.range)) {
                appearance = appearance.copy(range = PremiumSettings.ranges[it])
                refreshPreview()
            }
        }
        button("Save widget settings") {
            PremiumSettings.save(this, widgetId, appearance)
            val manager = AppWidgetManager.getInstance(this)
            PremiumWidgetRenderer.update(this, manager, widgetId, kind, Repository.current(this))
            if (Repository.auth(this)?.currentUser != null) {
                WidgetRefresh.schedule(this)
                WidgetRefresh.request(this)
            }
            if (configuring) {
                setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId))
                finish()
            } else Toast.makeText(this, "Widget settings saved", Toast.LENGTH_SHORT).show()
        }
        button("Refresh now") { sync() }
        button("Open GATE Study Lab") {
            startActivity(Intent(this, MainActivity::class.java))
        }
        button("Continue practice on website") {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://aditya-madhu.github.io/gate-cse-study-lab/")))
        }
        label("Data refreshes periodically and after manual sync. Widget colors and history range are stored on this device.", 12f)
        refreshPreview()
    }

    private fun refreshPreview() {
        if (!::chartView.isInitialized || !::choices.isInitialized || !::selectedDetail.isInitialized) return
        val cached = Repository.current(this)
        val palette = WidgetPalette.resolve(this, kind, appearance)
        chart = PremiumChart.draw(kind, cached, palette, appearance, if (kind.large) 400 else 210)
        chartView.setImageBitmap(chart.bitmap)
        chartView.setBackgroundResource(palette.drawable)
        chartView.contentDescription = chart.summary
        status.text = WidgetRenderer.stamp(cached)
        choices.visibility = if (chart.hits.isEmpty()) View.GONE else View.VISIBLE
        choices.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, chart.hits.map { it.label })
        choices.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: AdapterView<*>?) {}
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, itemId: Long) {
                selectedDetail.text = chart.hits.getOrNull(position)?.detail ?: chart.summary
            }
        }
        selectedDetail.text = chart.hits.firstOrNull()?.detail ?: chart.summary
    }

    private fun sync() {
        if (syncing) return
        if (Repository.auth(this)?.currentUser == null) {
            startActivity(Intent(this, MainActivity::class.java))
            return
        }
        syncing = true
        status.text = "Synchronizing…"
        lifecycleScope.launch {
            try {
                val ok = Repository.sync(this@PremiumWidgetActivity)
                WidgetRenderer.updateAll(this@PremiumWidgetActivity)
                refreshPreview()
                if (!ok) status.text = "Sign in to refresh"
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (_: Exception) {
                refreshPreview()
                status.text = "Sync unavailable · showing saved progress"
            } finally {
                syncing = false
            }
        }
    }
}
