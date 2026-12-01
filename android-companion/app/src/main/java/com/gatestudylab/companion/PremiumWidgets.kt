package com.gatestudylab.companion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.view.View
import android.widget.RemoteViews

enum class PremiumKind(val title: String, val provider: Class<out PremiumWidget>, val layout: Int, val large: Boolean, val design: String) {
    EXAM("Exam countdown", PremiumExamWidget::class.java, R.layout.premium_exam, false, "navy"),
    GOAL("Today's goal", PremiumGoalWidget::class.java, R.layout.premium_goal, false, "cream"),
    MASTERY("Subject mastery", PremiumMasteryWidget::class.java, R.layout.premium_mastery, false, "stone"),
    ACTIVITY("Study activity", PremiumActivityWidget::class.java, R.layout.premium_activity, false, "navy"),
    SYLLABUS("Syllabus progress", PremiumSyllabusWidget::class.java, R.layout.premium_syllabus, false, "plum"),
    WEEKLY("Weekly performance", PremiumWeeklyWidget::class.java, R.layout.premium_weekly, false, "ice"),
    FOCUS("Daily focus", PremiumFocusWidget::class.java, R.layout.premium_focus, false, "blush"),
    FORECAST("Preparation forecast", PremiumForecastWidget::class.java, R.layout.premium_forecast, false, "green"),
    DASHBOARD("Study dashboard", PremiumDashboardWidget::class.java, R.layout.premium_dashboard, true, "slate"),
    PLANNER("Daily study planner", PremiumPlannerWidget::class.java, R.layout.premium_planner, true, "cream"),
    READINESS("Exam readiness", PremiumReadinessWidget::class.java, R.layout.premium_readiness, true, "cobalt"),
    CALENDAR("Study calendar", PremiumCalendarWidget::class.java, R.layout.premium_calendar, true, "sage");
    companion object {
        fun forWidget(context: Context, id: Int): PremiumKind? {
            val name = AppWidgetManager.getInstance(context).getAppWidgetInfo(id)?.provider ?: return null
            if (name.packageName != context.packageName) return null
            return entries.firstOrNull { it.provider.name == name.className }
        }
    }
}

abstract class PremiumWidget : GateWidget() {
    override fun onDeleted(context: Context, ids: IntArray) {
        ids.forEach { PremiumSettings.remove(context, it) }
        super.onDeleted(context, ids)
    }
}

class PremiumExamWidget : PremiumWidget()
class PremiumGoalWidget : PremiumWidget()
class PremiumMasteryWidget : PremiumWidget()
class PremiumActivityWidget : PremiumWidget()
class PremiumSyllabusWidget : PremiumWidget()
class PremiumWeeklyWidget : PremiumWidget()
class PremiumFocusWidget : PremiumWidget()
class PremiumForecastWidget : PremiumWidget()
class PremiumDashboardWidget : PremiumWidget()
class PremiumPlannerWidget : PremiumWidget()
class PremiumReadinessWidget : PremiumWidget()
class PremiumCalendarWidget : PremiumWidget()

data class WidgetAppearance(val theme: String = "Design", val accent: String = "Design", val range: Int = 60)

object PremiumSettings {
    val themes = listOf("Design", "System", "Light", "Dark", "AMOLED", "Translucent")
    val accents = listOf("Design", "Jade", "Blue", "Violet", "Amber")
    val ranges = listOf(30, 60, 90)
    private fun prefs(c: Context) = c.getSharedPreferences("gate_widget_appearance", Context.MODE_PRIVATE)
    fun read(c: Context, id: Int) = WidgetAppearance(
        prefs(c).getString("theme_$id", "Design")?.takeIf { it in themes } ?: "Design",
        prefs(c).getString("accent_$id", "Design")?.takeIf { it in accents } ?: "Design",
        prefs(c).getInt("range_$id", 60).takeIf { it in ranges } ?: 60
    )
    fun save(c: Context, id: Int, a: WidgetAppearance) {
        prefs(c).edit().putString("theme_$id", a.theme).putString("accent_$id", a.accent).putInt("range_$id", a.range).apply()
    }
    fun remove(c: Context, id: Int) {
        prefs(c).edit().remove("theme_$id").remove("accent_$id").remove("range_$id").apply()
    }
}

data class WidgetPalette(val background: Int, val ink: Int, val muted: Int, val accent: Int, val track: Int, val drawable: Int) {
    companion object {
        private fun color(hex: String) = Color.parseColor(hex)
        private fun palette(bg: String, ink: String, muted: String, accent: String, track: String, res: Int) =
            WidgetPalette(color(bg), color(ink), color(muted), color(accent), color(track), res)
        private val designs = mapOf(
            "navy" to palette("#162238", "#F4F7FE", "#B9C9E4", "#91B0FF", "#354869", R.drawable.premium_navy),
            "cream" to palette("#FFF8EF", "#21362D", "#55665D", "#147950", "#D9E9DB", R.drawable.premium_cream),
            "stone" to palette("#F6F2ED", "#252C36", "#535E69", "#227E62", "#E0DFDC", R.drawable.premium_stone),
            "plum" to palette("#302243", "#F8F2FF", "#DDD0F0", "#B4A3FF", "#58476B", R.drawable.premium_plum),
            "ice" to palette("#E8F2FF", "#142C52", "#476181", "#426DCB", "#CCDDF5", R.drawable.premium_ice),
            "blush" to palette("#FFF0E9", "#482C26", "#73594F", "#AE5238", "#F3D7CA", R.drawable.premium_blush),
            "green" to palette("#193D32", "#F1FFF8", "#B6D6C5", "#90E0B3", "#3C6153", R.drawable.premium_green),
            "slate" to palette("#1C2536", "#F4F7FF", "#B2BFD6", "#AAA5FF", "#3F4A62", R.drawable.premium_slate),
            "cobalt" to palette("#213975", "#F1F5FF", "#BACBF4", "#AAC0FF", "#445C93", R.drawable.premium_cobalt),
            "sage" to palette("#E9F4E5", "#203D30", "#446653", "#287844", "#CBDECB", R.drawable.premium_sage),
            "light" to palette("#FAFAFC", "#172339", "#526175", "#176C58", "#DDE5ED", R.drawable.premium_light),
            "dark" to palette("#202735", "#F4F6FC", "#B6C3D3", "#9DC7FF", "#42516B", R.drawable.premium_dark),
            "amoled" to palette("#000000", "#F7F7F8", "#C0C4D0", "#91E4BB", "#303540", R.drawable.premium_amoled),
            "glass" to palette("#E61D2638", "#FFFFFF", "#D5DEEB", "#9AE8C4", "#52647C", R.drawable.premium_glass)
        )
        fun resolve(context: Context, kind: PremiumKind, appearance: WidgetAppearance): WidgetPalette {
            val dark = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK == Configuration.UI_MODE_NIGHT_YES
            val name = when (appearance.theme) {
                "System" -> if (dark) "dark" else "light"
                "Light" -> "light"
                "Dark" -> "dark"
                "AMOLED" -> "amoled"
                "Translucent" -> "glass"
                else -> kind.design
            }
            val result = designs.getValue(name)
            val light = android.graphics.Color.red(result.ink) < 140
            val accent = when (appearance.accent) {
                "Jade" -> if (light) "#176E4C" else "#91E5B8"
                "Blue" -> if (light) "#295BA6" else "#A3C6FF"
                "Violet" -> if (light) "#6D46B6" else "#C8B6FF"
                "Amber" -> if (light) "#9B560D" else "#FFD68A"
                else -> return result
            }
            return result.copy(accent = color(accent))
        }
    }
}

object PremiumWidgetRenderer {
    fun updateAll(context: Context, cached: Cached) {
        val manager = AppWidgetManager.getInstance(context)
        PremiumKind.entries.forEach { kind ->
            manager.getAppWidgetIds(ComponentName(context, kind.provider)).forEach { id ->
                update(context, manager, id, kind, cached)
            }
        }
    }

    fun update(context: Context, manager: AppWidgetManager, id: Int, kind: PremiumKind, cached: Cached) {
        val appearance = PremiumSettings.read(context, id)
        val palette = WidgetPalette.resolve(context, kind, appearance)
        val options = manager.getAppWidgetOptions(id)
        val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250).coerceAtLeast(200)
        val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, if (kind.large) 230 else 130).coerceAtLeast(110)
        val chartHeight = ((height - 62) * 480f / (width - 20)).toInt().coerceIn(if (kind.large) 235 else 140, 560)
        val chart = PremiumChart.draw(kind, cached, palette, appearance, chartHeight)
        val views = RemoteViews(context.packageName, kind.layout)
        views.setInt(R.id.premium_root, "setBackgroundResource", palette.drawable)
        views.setTextColor(R.id.premium_title, palette.ink)
        views.setTextColor(R.id.premium_stamp, palette.muted)
        views.setTextColor(R.id.premium_settings, palette.accent)
        views.setTextColor(R.id.premium_refresh, palette.accent)
        views.setImageViewBitmap(R.id.premium_chart, chart.bitmap)
        views.setContentDescription(R.id.premium_chart, chart.summary + ". Tap for details")
        views.setTextViewText(R.id.premium_stamp, WidgetRenderer.stamp(cached))
        fun detail(mode: String, code: Int): PendingIntent {
            val intent = Intent(context, PremiumWidgetActivity::class.java)
                .setAction("com.gatestudylab.companion.PREMIUM_$mode")
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id)
            return PendingIntent.getActivity(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }
        views.setOnClickPendingIntent(R.id.premium_chart, detail("DETAIL", id))
        views.setOnClickPendingIntent(R.id.premium_root, detail("DETAIL", id))
        views.setOnClickPendingIntent(R.id.premium_settings, detail("SETTINGS", id))
        views.setOnClickPendingIntent(R.id.premium_refresh, PendingIntent.getBroadcast(
            context, id, Intent(context, kind.provider).setAction("com.gatestudylab.companion.REFRESH"),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        ))
        manager.updateAppWidget(id, views)
    }
}
