package com.gatestudylab.companion
import java.time.Instant
import org.junit.Test
import org.junit.Assert.*
class ProgressTest{
 @Test fun automaticGoalUsesOpeningBalanceAndIstDays(){
 val qs=(1..10).map{Question(it.toString(),"OS")}
 val now=Instant.parse("2027-02-04T12:00:00Z")
 for(n in listOf(0,3,10)){
 val attempts=qs.take(n).map{Attempt(it.id,"a",now,true)}
 val p=ProgressMath.calculate(qs,attempts,"2027-02-06",0,null,now)
 assertEquals(5,p.goal);assertEquals((5-n).coerceAtLeast(0),p.dailyLeft)
 }
 }
 @Test fun dailyAndLatest(){
 val q=listOf(Question("A","TOC"),Question("B","TOC"),Question("C","OS"))
 val a=listOf(Attempt("A","1",Instant.parse("2026-11-30T10:00:00Z"),true),Attempt("A","2",Instant.parse("2026-11-30T20:00:00Z"),false),Attempt("B","3",Instant.parse("2026-12-01T01:00:00Z"),true))
 val p=ProgressMath.calculate(q,a+a,null,20,5,Instant.parse("2026-12-01T05:00:00Z"))
 assertEquals(2,p.attempted);assertEquals(1,p.correct);assertEquals(1,p.todayNew);assertEquals(2,p.todayUnique);assertEquals(2,p.streak);assertEquals(4,p.dailyLeft);assertEquals(1,p.remaining)
 }
 @Test fun expired(){
 val p=ProgressMath.calculate(listOf(Question("A","OS")),emptyList(),"2027-02-06",20,null,Instant.parse("2027-02-06T00:00:00Z"))
 assertEquals(0L,p.daysLeft);assertEquals(0,p.goal);assertNull(p.accuracy)
 }
}
