package com.gatestudylab.companion

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.roundToInt

data class ChartHit(val bounds: RectF, val label: String, val detail: String)
data class WidgetChart(val bitmap: Bitmap, val summary: String, val hits: List<ChartHit>)

object PremiumChart {
    private const val WIDTH = 480
    private val displayDate = DateTimeFormatter.ofPattern("d MMM", Locale.ENGLISH)
    private val fullDate = DateTimeFormatter.ofPattern("EEE, d MMM yyyy", Locale.ENGLISH)
    private val month = DateTimeFormatter.ofPattern("MMM", Locale.ENGLISH)

    fun shortSubject(subject: String) = when (subject) {
        "Theory of Computation" -> "TOC"
        "Computer Organization & Architecture" -> "COA"
        "Computer Networks" -> "CN"
        "Database Management Systems" -> "DBMS"
        "Operating Systems" -> "OS"
        "Engineering Mathematics" -> "Engg Maths"
        "Discrete Mathematics" -> "Discrete Maths"
        "General Aptitude" -> "Aptitude"
        else -> subject
    }

    private fun pct(n: Int, total: Int) = if (total <= 0) 0 else (n * 100.0 / total).roundToInt()
    private fun time(seconds: Double?): String {
        val value = seconds?.toLong() ?: return "—"
        return if (value >= 3600) "%dh %02dm".format(Locale.ENGLISH, value / 3600, value % 3600 / 60)
        else "%dm %02ds".format(Locale.ENGLISH, value / 60, value % 60)
    }
    private fun pace(n: Double) = String.format(Locale.ENGLISH, "%.1f", n)

    fun draw(kind: PremiumKind, cached: Cached, palette: WidgetPalette, appearance: WidgetAppearance, height: Int): WidgetChart {
        val chart = Drawing(palette, height)
        val p = cached.progress
        val a = cached.analytics
        if (kind != PremiumKind.EXAM && (!cached.signedIn || cached.syncedAt == null)) {
            chart.text(if (cached.signedIn) "Waiting for sync" else "Sign in to Study Lab", 10f, height * .44f, 29f, palette.ink, true)
            chart.text("Tap here to connect your progress", 10f, height * .70f, 19f, palette.muted)
            chart.content.add(if(cached.signedIn) "Waiting for first sync" else "Sign in to view your progress")
            return chart.result()
        }
        when (kind) {
            PremiumKind.EXAM -> chart.exam(p)
            PremiumKind.GOAL -> chart.goal(p)
            PremiumKind.MASTERY -> chart.mastery(p)
            PremiumKind.ACTIVITY -> chart.activity(a, appearance.range, false, p.streak)
            PremiumKind.SYLLABUS -> chart.syllabus(p)
            PremiumKind.WEEKLY -> chart.week(a, p.goal)
            PremiumKind.FOCUS -> chart.focus(a)
            PremiumKind.FORECAST -> chart.forecast(p, a.forecast)
            PremiumKind.DASHBOARD -> chart.dashboard(p)
            PremiumKind.PLANNER -> chart.planner(p, a)
            PremiumKind.READINESS -> chart.readiness(p, a)
            PremiumKind.CALENDAR -> chart.activity(a, appearance.range, true, p.streak)
        }
        return chart.result()
    }

    private class Drawing(val colors: WidgetPalette, height: Int) {
        val h = height.toFloat()
        val bitmap = Bitmap.createBitmap(WIDTH, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        val hits = mutableListOf<ChartHit>()
        val content = mutableListOf<String>()

        fun result(): WidgetChart = WidgetChart(bitmap, content.distinct().joinToString("; "), hits.toList())

        fun text(value: String, x: Float, y: Float, size: Float, color: Int = colors.ink, bold: Boolean = false, width: Float = WIDTH - x) {
            paint.style = Paint.Style.FILL
            paint.color = color
            paint.textSize = size
            paint.typeface = if (bold) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
            paint.textAlign = Paint.Align.LEFT
            var label = value
            if (paint.measureText(label) > width) {
                val count = paint.breakText(label, true, (width - paint.measureText("…")).coerceAtLeast(0f), null)
                label = label.take(count) + "…"
            }
            canvas.drawText(label, x, y, paint)
        }

        private fun box(x: Float, y: Float, w: Float, ht: Float, color: Int, radius: Float = 9f) {
            if (w <= 0 || ht <= 0) return
            paint.style = Paint.Style.FILL
            paint.color = color
            canvas.drawRoundRect(x, y, x+w, y+ht, radius, radius, paint)
        }

        private fun bar(x: Float, y: Float, w: Float, ht: Float, fraction: Float, tint: Int = colors.accent) {
            box(x, y, w, ht, colors.track, ht/2)
            box(x, y, w * fraction.coerceIn(0f, 1f), ht, tint, ht/2)
        }

        private fun line(x1: Float, y1: Float, x2: Float, y2: Float) {
            paint.color = colors.track
            paint.strokeWidth = 1.5f
            canvas.drawLine(x1,y1,x2,y2,paint)
        }

        private fun ring(cx: Float, cy: Float, radius: Float, percent: Int) {
            paint.style = Paint.Style.STROKE
            paint.strokeWidth = (radius * .18f).coerceAtLeast(7f)
            paint.strokeCap = Paint.Cap.ROUND
            val bounds = RectF(cx-radius,cy-radius,cx+radius,cy+radius)
            paint.color = colors.track
            canvas.drawArc(bounds,0f,360f,false,paint)
            paint.color = colors.accent
            if (percent > 0) canvas.drawArc(bounds,-90f,percent.coerceIn(0,100)*3.6f,false,paint)
            paint.style = Paint.Style.FILL
            paint.textAlign = Paint.Align.CENTER
            paint.typeface = Typeface.DEFAULT_BOLD
            paint.color = colors.ink
            paint.textSize = radius * .57f
            canvas.drawText("$percent%", cx, cy + radius * .20f, paint)
            paint.textAlign = Paint.Align.LEFT
        }

        private fun hit(x: Float,y: Float,w: Float,ht: Float,label: String,detail: String) {
            hits += ChartHit(RectF(x,y,x+w,y+ht), label, detail)
            content += detail
        }

        private fun subjectRows(rows: List<SubjectProgress>, top: Float, bottom: Float, accuracy: Boolean = false) {
            val gap = (bottom-top)/rows.size.coerceAtLeast(1)
            rows.forEachIndexed { i, q ->
                val y = top + i*gap
                val value = if (accuracy) pct(q.correct,q.attempted) else pct(q.attempted,q.total)
                val label = if (accuracy && q.attempted==0) "—" else "$value%"
                text(shortSubject(q.subject), 4f,y+gap*.69f, (gap*.50f).coerceIn(12f,20f),colors.ink,true,142f)
                bar(150f,y+gap*.37f,255f,(gap*.27f).coerceIn(5f,12f),value/100f)
                text(label,416f,y+gap*.69f,(gap*.5f).coerceIn(12f,20f),colors.ink,true)
                hit(0f,y,480f,gap,shortSubject(q.subject),
                    "${q.subject}: ${q.attempted} of ${q.total} attempted, ${q.correct} correct, ${q.total-q.attempted} remaining")
            }
        }

        fun exam(p: Progress) {
            text("${p.daysLeft} days", 4f,h*.43f,(h*.37f).coerceIn(32f,63f),colors.ink,true)
            text("+ ${p.hoursLeft}h remaining",4f,h*.62f,21f,colors.accent,true)
            text("Target ${p.date.format(displayDate)} ${p.date.year} · IST",4f,h*.82f,20f,colors.muted)
            bar(4f,h*.92f,472f,8f,(p.daysLeft/90f).coerceIn(0f,1f))
            hit(0f,0f,480f,h,"Exam countdown","${p.daysLeft} days and ${p.hoursLeft} hours left until ${p.date} (IST); countdown bar spans 90 days")
        }

        fun goal(p: Progress) {
            text("${p.todayNew} / ${p.goal}",4f,h*.45f,(h*.33f).coerceIn(28f,55f),colors.ink,true,275f)
            text("New questions today",4f,h*.65f,19f,colors.muted)
            text(if(p.dailyLeft==0) "Target reached" else "${p.dailyLeft} to go",4f,h*.86f,21f,colors.accent,true,280f)
            ring(380f,h*.52f,(h*.36f).coerceIn(36f,80f),p.dailyPercent)
            hit(0f,0f,480f,h,"Daily goal","${p.todayNew} of ${p.goal} first-time questions today; ${p.dailyLeft} remaining; ${p.dailyPercent}% complete")
        }

        fun mastery(p: Progress) {
            val count = ((h / 32).toInt()).coerceIn(4, minOf(13,p.subjects.size.coerceAtLeast(4)))
            val rows = p.subjects.sortedWith(compareByDescending<SubjectProgress> { it.attempted }.thenBy { it.subject }).take(count)
            subjectRows(rows,1f,h-3f)
            content += "Subject completion is attempted divided by total questions"
        }

        fun activity(a: PremiumAnalytics, range: Int, large: Boolean, streak: Int) {
            val days = a.recent(range)
            val active = days.count{it.attempts>0}
            val start = days.first().date.minusDays((days.first().date.dayOfWeek.value-1).toLong())
            val weeks = (java.time.temporal.ChronoUnit.DAYS.between(start,a.today)/7+1).toInt()
            val top = if(large) 68f else 18f
            val x = if(large) 36f else 166f
            val availableW = WIDTH-x-8
            val availableH = h-top-24
            val step = minOf(availableW/weeks, availableH/7)
            val size = (step-3f).coerceAtLeast(2f)
            val peak = days.maxOfOrNull{it.attempts}?.coerceAtLeast(1)?:1
            if(large){
                text("$active active days",4f,32f,30f,colors.ink,true)
                text("$streak-day streak · Last $range days",4f,54f,18f,colors.muted)
            } else {
                text("$active",4f,h*.36f,(h*.32f).coerceIn(28f,52f),colors.accent,true,150f)
                text("active days",4f,h*.53f,18f,colors.ink,true,150f)
                text("Last $range days",4f,h*.72f,16f,colors.muted,false,150f)
            }
            val labels = listOf("M","T","W","T","F","S","S")
            labels.forEachIndexed { i,d -> text(d,x-15f,top+i*step+size*.80f, minOf(step*.72f,13f),colors.muted) }
            days.forEach { d ->
                val offset=java.time.temporal.ChronoUnit.DAYS.between(start,d.date).toInt()
                val col=offset/7; val row=offset%7
                val left=x+col*step;val y=top+row*step
                val alpha = if(d.attempts==0) 0f else .35f+.65f*(d.attempts.toFloat()/peak)
                val tint=blend(colors.track,colors.accent,alpha)
                box(left,y,size,size,tint,3f)
                hit(left,y,step,step,d.date.format(fullDate),"${d.date.format(fullDate)}: ${d.attempts} attempts, ${d.newQuestions} new, ${d.correct} correct")
            }
            text("Less",x, h-4f,12f,colors.muted)
            for(i in 0..3)box(x+38f+i*16f,h-16f,12f,12f,blend(colors.track,colors.accent,i/3f),3f)
            text("More",x+110f,h-4f,12f,colors.muted)
            content.add(0,"$active active days in last $range days; streak $streak days")
        }

        private fun blend(a: Int,b: Int,f: Float): Int {
            fun ch(shift:Int)=(((a shr shift and 255)*(1-f)+(b shr shift and 255)*f).roundToInt()).coerceIn(0,255)
            return android.graphics.Color.rgb(ch(16),ch(8),ch(0))
        }

        fun syllabus(p: Progress) {
            val reserve=(h*.27f).coerceAtLeast(36f)
            val upper=h-reserve
            ring(68f,upper*.5f,(upper*.39f).coerceIn(30f,68f),p.percent)
            text("${p.attempted} / ${p.total}",154f,upper*.43f,35f,colors.ink,true)
            text("attempted · ${p.remaining} left",154f,upper*.70f,21f,colors.accent,true)
            hit(0f,0f,480f,upper,"Coverage","${p.attempted} of ${p.total} attempted (${p.percent}%)")
            val values=listOf("Correct" to p.correct,"Incorrect" to (p.attempted-p.correct),"Unattempted" to p.remaining)
            values.forEachIndexed { i,(label,n) ->
                val x=i*160f+4f
                text(label,x,upper+reserve*.35f,16f,colors.muted,false,155f)
                text(n.toString(),x,upper+reserve*.86f,23f,colors.ink,true)
                hit(x,upper,150f,reserve,label,"$n $label questions")
            }
        }

        fun week(a: PremiumAnalytics, goal: Int) {
            val days=a.recent(7)
            val n=days.sumOf { it.newQuestions }
            text(n.toString(),4f,h*.35f,(h*.30f).coerceIn(28f,48f),colors.ink,true,140f)
            text("new in 7 days",4f,h*.56f,17f,colors.muted,false,145f)
            val target=goal*7
            text(if(target>0) "${pct(n,target)}% of goal" else "No daily goal",4f,h*.78f,18f,colors.accent,true,148f)
            val x=162f;val top=10f;val bottom=h-23f;val maxValue=max(goal,days.maxOf{it.newQuestions}).coerceAtLeast(1)
            val gap=(WIDTH-x-8)/days.size
            if(goal>0){
                val lineY=bottom-(bottom-top)*goal/maxValue
                paint.color=colors.muted; paint.strokeWidth=1.3f; paint.pathEffect=android.graphics.DashPathEffect(floatArrayOf(6f,5f),0f)
                canvas.drawLine(x,lineY,WIDTH-2f,lineY,paint);paint.pathEffect=null
            }
            days.forEachIndexed { i,d->
                val left=x+i*gap
                val bh=(bottom-top)*d.newQuestions/maxValue
                box(left+gap*.21f,bottom-bh,gap*.58f,bh,colors.accent,4f)
                text(d.date.dayOfWeek.name.take(1),left+gap*.32f,h-4f,15f,colors.muted,true)
                hit(left,top,gap,h-top,d.date.format(fullDate),"${d.date.format(fullDate)}: ${d.newQuestions} new questions; ${d.attempts} attempts")
            }
            content.add(0,"$n new questions in the last seven days; comparison uses current goal $goal per day")
        }

        fun focus(a: PremiumAnalytics) {
            text(time(a.todaySeconds),4f,h*.34f,(h*.28f).coerceIn(29f,49f),colors.ink,true)
            text("Recorded practice today",4f,h*.51f,18f,colors.muted)
            val total=a.todaySeconds
            if(total==null||total<=0){
                text(if(total==null)"No timed attempts yet" else "No recorded time yet",4f,h*.79f,20f,colors.accent,true)
                content += "Recorded practice time today: ${time(total)}"
                return
            }
            val list=a.focus.take(3)
            val other= (total-list.sumOf{it.seconds}).coerceAtLeast(0.0)
            val segments=list.map{it.subject to it.seconds} + if(other>0) listOf("Other" to other) else emptyList()
            var left=4f
            val top=h*.61f
            segments.forEachIndexed { i,(subject,seconds)->
                val w=(472*seconds/total).toFloat()
                val tint=blend(colors.accent,colors.muted,i*.20f)
                box(left,top,(w-3).coerceAtLeast(1f),15f,tint,4f)
                hit(left,top,w,20f,shortSubject(subject),"$subject: ${time(seconds)} recorded practice")
                left+=w
                val tx=i* (472f/segments.size)+4f
                text(shortSubject(subject),tx,h*.85f,16f,colors.ink,true,472f/segments.size-5)
                text(time(seconds),tx,h*.98f,14f,colors.muted,false,472f/segments.size-5)
            }
            content.add(0,"Recorded practice time today: ${time(total)} from submitted attempts")
        }

        fun forecast(p: Progress, f: Forecast) {
            text(f.dailyRequired?.let{"$it/day"}?: "—",4f,h*.31f,34f,colors.ink,true,226f)
            text("Required pace",4f,h*.45f,17f,colors.muted)
            text("${pace(f.recentPace)}/day",248f,h*.31f,34f,colors.accent,true)
            text("Last 14 days",248f,h*.45f,17f,colors.muted)
            val finish=f.finish?.format(displayDate)?:"—"
            text("Finish: $finish",4f,h*.66f,20f,colors.ink,true,234f)
            text("Target: ${f.deadline.format(displayDate)}",248f,h*.66f,20f,colors.ink,true)
            val status=when{
                p.remaining==0 -> "All questions attempted"
                f.dailyRequired==null -> "Revision deadline reached"
                f.finish==null -> "More history needed"
                !f.finish.isAfter(f.deadline) -> "On track"
                else -> "Increase daily pace"
            }
            text(status,4f,h*.87f,21f,colors.accent,true)
            val fraction=if(f.dailyRequired==null||f.dailyRequired==0) if(p.remaining==0)1f else 0f else (f.recentPace/f.dailyRequired).toFloat()
            bar(4f,h*.93f,472f,7f,fraction)
            hit(0f,0f,480f,h,"Forecast","Required ${f.dailyRequired?:"—"} new per day; recent ${pace(f.recentPace)} per day, projected finish ${f.finish?:"unavailable"}, revision deadline ${f.deadline}; $status")
        }

        fun dashboard(p: Progress) {
            val upper=h*.50f
            ring(91f,upper*.48f,(upper*.38f).coerceIn(36f,77f),p.percent)
            text("${p.attempted} / ${p.total}",190f,upper*.25f,31f,colors.ink,true)
            text("${p.remaining} remaining",190f,upper*.46f,22f,colors.accent,true)
            text("${p.todayNew}/${p.goal} today",190f,upper*.68f,21f,colors.ink,true)
            text("${p.streak}-day streak",190f,upper*.88f,20f,colors.muted)
            hit(0f,0f,480f,upper,"Overall progress","${p.attempted} of ${p.total} attempted; ${p.remaining} left; today ${p.todayNew} of ${p.goal}; streak ${p.streak}")
            line(4f,upper,476f,upper)
            subjectRows(p.subjects.sortedByDescending{it.attempted}.take(if(h>420)6 else 4),upper+5f,h-2f)
        }

        fun planner(p: Progress,a: PremiumAnalytics) {
            text("${p.todayNew} / ${p.goal} questions",4f,h*.14f,34f,colors.ink,true)
            bar(4f,h*.19f,472f,11f,p.dailyPercent/100f)
            text("Suggested topics · today",4f,h*.32f,18f,colors.muted)
            val rows=a.plan
            if(rows.isEmpty()){
                text("No topics needed",4f,h*.55f,26f,colors.accent,true)
                content += "No topics needed for today's goal"
            }
            val start=h*.36f;val step=(h*.55f)/rows.size.coerceAtLeast(1)
            rows.forEachIndexed { i,r->
                val top=start+i*step
                box(4f,top,472f,step-5f,colors.track,10f)
                text(if(r.completed>=r.target)"✓" else "○",14f,top+step*.5f,22f,colors.accent,true)
                text(shortSubject(r.subject),44f,top+step*.35f,16f,colors.muted,true,310f)
                text(r.topic,44f,top+step*.75f,(step*.32f).coerceIn(13f,21f),colors.ink,true,330f)
                text("${r.completed}/${r.target}",380f,top+step*.56f,19f,colors.ink,true,90f)
                hit(4f,top,472f,step,shortSubject(r.subject)+" · "+r.topic,"${r.subject} · ${r.topic}: ${r.completed} new today, suggested target ${r.target}")
            }
            text("Tap to view plan & practice",4f,h-3f,17f,colors.accent,true)
            content.add(0,"Today ${p.todayNew} of ${p.goal}; suggestions use remaining question bank at start of day")
        }

        fun readiness(p: Progress,a: PremiumAnalytics) {
            val upper=h*.58f
            text(p.accuracy?.let{"$it%"}?:"—",4f,upper*.53f,58f,colors.ink,true,184f)
            text("Practice accuracy",4f,upper*.76f,17f,colors.muted,false,184f)
            val values=listOf("Correct" to p.correct.toString(),"Incorrect" to (p.attempted-p.correct).toString(),"Unattempted" to p.remaining.toString(),"Median time" to time(a.medianSeconds))
            values.forEachIndexed { i,(label,value)->
                val x=194f+(i%2)*142f; val y=(i/2)*(upper*.48f)
                val row=upper*.44f
                box(x,y,134f,row,colors.track,9f)
                text(value,x+7f,y+row*.52f,(row*.35f).coerceIn(17f,27f),colors.ink,true,120f)
                text(label,x+7f,y+row*.81f,14f,colors.muted,false,120f)
                hit(x,y,134f,row,label,"$label: $value")
            }
            line(4f,upper,476f,upper)
            text("Latest-answer accuracy by subject",4f,upper+19f,16f,colors.muted)
            subjectRows(p.subjects.filter{it.attempted>0}.sortedByDescending{it.attempted}.take(if(h>420)5 else 3),upper+23f,h-1f,true)
            content.add(0,"Latest-answer practice accuracy: ${p.accuracy?.let{"$it%"}?:"unavailable"}; median of last 20 timed attempts")
        }
    }
}
