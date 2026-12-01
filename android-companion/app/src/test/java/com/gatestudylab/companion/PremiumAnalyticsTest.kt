package com.gatestudylab.companion

import java.time.Instant
import org.junit.Assert.*
import org.junit.Test

class PremiumAnalyticsTest {
    private val now = Instant.parse("2026-12-01T07:00:00Z")
    private val questions = listOf(
        Question("a", "OS", "Deadlocks"), Question("b", "OS", "Deadlocks"),
        Question("c", "DBMS", "SQL"), Question("d", "TOC", "Automata")
    )

    @Test fun aggregatesFirstAttemptsByIstAndDeduplicatesTimedRetries() {
        val yesterday = Attempt("a", "old", Instant.parse("2026-11-30T18:29:59Z"), false)
        val retry = Attempt("a", "retry", Instant.parse("2026-11-30T18:30:00Z"), true, 120.0)
        val first = Attempt("b", "new", Instant.parse("2026-12-01T05:00:00Z"), false, 60.0)
        val entries = listOf(yesterday, retry, first, first)
        val p = ProgressMath.calculate(questions, entries, "2027-02-06", 20, 3, now)
        val a = PremiumAnalytics.calculate(questions, entries, p, 20, now)
        assertEquals(1, a.days.last().newQuestions)
        assertEquals(2, a.days.last().attempts)
        assertEquals(1, a.days.last().correct)
        assertEquals(180.0, a.todaySeconds!!, 0.001)
        assertEquals(90.0, a.medianSeconds!!, 0.001)
        assertEquals(180.0, a.focus.single().seconds, 0.001)
        assertEquals(90, a.days.size)
    }

    @Test fun missingTimeIsUnavailableAndForecastNeedsPace() {
        val p = ProgressMath.calculate(questions, emptyList(), "2027-02-06", 20, 3, now)
        val a = PremiumAnalytics.calculate(questions, emptyList(), p, 20, now)
        assertNull(a.todaySeconds)
        assertNull(a.medianSeconds)
        assertNull(a.forecast.finish)
        assertEquals(0.0, a.forecast.recentPace, 0.0)
        assertEquals(3, a.plan.sumOf { it.target })
    }

    @Test fun planUsesStartOfDayBankAndDisplaysSubmittedNewQuestions() {
        val first = Attempt("a", "new", Instant.parse("2026-12-01T05:00:00Z"), true, 60.0)
        fun analytics(entries: List<Attempt>): PremiumAnalytics {
            val p = ProgressMath.calculate(questions, entries, "2027-02-06", 20, 3, now)
            return PremiumAnalytics.calculate(questions, entries, p, 20, now)
        }
        val before = analytics(emptyList())
        val after = analytics(listOf(first))
        assertEquals(before.plan.map { it.topic to it.target }, after.plan.map { it.topic to it.target })
        assertEquals(1, after.plan.first { it.topic == "Deadlocks" }.completed)
    }
}
