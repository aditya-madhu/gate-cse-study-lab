package com.gatestudylab.companion

import java.time.Instant
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import kotlin.math.ceil

data class DayStats(val date: LocalDate, val newQuestions: Int, val attempts: Int, val correct: Int, val seconds: Double?)
data class TopicTarget(val subject: String, val topic: String, val completed: Int, val target: Int)
data class FocusTime(val subject: String, val seconds: Double)
data class Forecast(val dailyRequired: Int?, val recentPace: Double, val finish: LocalDate?, val deadline: LocalDate)
data class PremiumAnalytics(
    val today: LocalDate,
    val days: List<DayStats>,
    val plan: List<TopicTarget>,
    val focus: List<FocusTime>,
    val medianSeconds: Double?,
    val forecast: Forecast
) {
    val todaySeconds: Double? get() = days.lastOrNull()?.seconds
    fun recent(count: Int) = days.takeLast(count)

    companion object {
        fun calculate(
            questions: List<Question>, input: List<Attempt>, progress: Progress,
            revision: Int, now: Instant = Instant.now()
        ): PremiumAnalytics {
            val today = now.atZone(ProgressMath.ist).toLocalDate()
            val bank = questions.associateBy { it.id }
            val valid = input.filter { it.qid in bank && !it.at.isAfter(now) }
                .distinctBy { it.qid to it.id }
            val ordered = valid.sortedWith(compareBy<Attempt> { it.at }.thenBy { it.id })
            fun date(attempt: Attempt) = attempt.at.atZone(ProgressMath.ist).toLocalDate()
            val first = ordered.distinctBy { it.qid }
            val daily = ordered.groupBy(::date)
            val firstDaily = first.groupBy(::date)
            val days = (89 downTo 0).map { offset ->
                val day = today.minusDays(offset.toLong())
                val entries = daily[day].orEmpty()
                val times = entries.mapNotNull { it.seconds?.takeIf { n -> n.isFinite() && n >= 0 } }
                DayStats(day, firstDaily[day].orEmpty().size, entries.size,
                    entries.count { it.correct }, times.takeIf { it.isNotEmpty() }?.sum())
            }

            // Targets use the start-of-day remaining bank, so a day's suggested topics
            // don't move simply because another answer was submitted.
            val beforeToday = first.filter { date(it) < today }.map { it.qid }.toSet()
            val todayIds = firstDaily[today].orEmpty().map { it.qid }.toSet()
            val candidates = questions.filter { it.id !in beforeToday }
                .groupBy { it.subject to it.topic }
                .entries.sortedWith(compareByDescending<Map.Entry<Pair<String, String>, List<Question>>> { it.value.size }
                    .thenBy { it.key.first }.thenBy { it.key.second })
                .take(3)
            val allocated = IntArray(candidates.size)
            var budget = progress.goal.coerceAtMost(candidates.sumOf { it.value.size })
            while (budget > 0) {
                for (i in candidates.indices) {
                    if (budget > 0 && allocated[i] < candidates[i].value.size) {
                        allocated[i]++
                        budget--
                    }
                }
            }
            val plan = candidates.mapIndexedNotNull { i, entry ->
                allocated[i].takeIf { it > 0 }?.let {
                    TopicTarget(entry.key.first, entry.key.second, entry.value.count { q -> q.id in todayIds }, it)
                }
            }

            val focus = daily[today].orEmpty().filter { it.seconds?.let { n -> n.isFinite() && n >= 0 } == true }
                .groupBy { bank.getValue(it.qid).subject }
                .map { (subject, entries) -> FocusTime(subject, entries.sumOf { it.seconds!! }) }
                .sortedByDescending { it.seconds }
            val times = ordered.asReversed().mapNotNull { it.seconds?.takeIf { n -> n.isFinite() && n >= 0 } }
                .take(20).sorted()
            val median = if (times.isEmpty()) null else (times[(times.size-1)/2] + times[times.size/2]) / 2
            val deadline = progress.date.minusDays(revision.toLong())
            val available = ChronoUnit.DAYS.between(today, deadline).coerceAtLeast(0)
            val pace = days.takeLast(14).sumOf { it.newQuestions } / 14.0
            val required = when {
                progress.remaining == 0 -> 0
                available == 0L -> null
                else -> ceil(progress.remaining / available.toDouble()).toInt()
            }
            val finish = when {
                progress.remaining == 0 -> today
                pace <= 0 -> null
                else -> today.plusDays(ceil(progress.remaining / pace).toLong())
            }
            return PremiumAnalytics(today, days, plan, focus, median, Forecast(required, pace, finish, deadline))
        }
    }
}
