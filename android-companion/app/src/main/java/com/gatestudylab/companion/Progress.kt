package com.gatestudylab.companion
import java.time.*
import kotlin.math.ceil
data class Question(val id:String,val subject:String,val topic:String = "General")
data class Attempt(val qid:String,val id:String,val at:Instant,val correct:Boolean,val seconds:Double? = null)
data class SubjectProgress(val subject:String,val total:Int,val attempted:Int,val correct:Int)
data class Progress(val total:Int,val attempted:Int,val correct:Int,val todayNew:Int,val todayUnique:Int,val streak:Int,val daysLeft:Long,val hoursLeft:Long,val goal:Int,val subjects:List<SubjectProgress>,val date:LocalDate){
 val remaining get()=total-attempted
 val accuracy get()=if(attempted==0)null else correct*100/attempted
 val percent get()=if(total==0)0 else attempted*100/total
 val dailyPercent get()=if(goal==0){if(remaining==0)100 else 0}else (todayNew*100/goal).coerceIn(0,100)
 val dailyLeft get()=(goal-todayNew).coerceAtLeast(0)
}
object ProgressMath{
 val ist:ZoneId=ZoneId.of("Asia/Kolkata")
 val dates=setOf("2027-02-06","2027-02-07","2027-02-13","2027-02-14","2027-02-20","2027-02-21")
 fun calculate(questions:List<Question>,input:List<Attempt>,exam:String?,revision:Int,manualGoal:Int?,now:Instant=Instant.now()):Progress{
  val today=now.atZone(ist).toLocalDate()
  val known=questions.map{it.id}.toSet()
  val attempts=input.filter{it.qid in known&&!it.at.isAfter(now)}.distinctBy{it.qid to it.id}
  val grouped=attempts.groupBy{it.qid}
  val latest=grouped.mapValues{(_,v)->v.maxWith(compareBy<Attempt>{it.at}.thenBy{it.id})}
  val daily=attempts.groupBy{it.at.atZone(ist).toLocalDate()}
  val todayNew=grouped.count{(_,v)->v.minOf{it.at}.atZone(ist).toLocalDate()==today}
  var day=if(today in daily)today else today.minusDays(1)
  var streak=0
  while(day in daily){streak++;day=day.minusDays(1)}
  val date=LocalDate.parse(exam?.takeIf{it in dates}?:"2027-02-06")
  val left=Duration.between(now,date.atStartOfDay(ist).toInstant()).seconds.coerceAtLeast(0)
  val remaining=questions.size-latest.size
  val studyDays=(date.toEpochDay()-today.toEpochDay()-revision.coerceIn(0,365)).coerceAtLeast(1)
  val auto=if(!today.isBefore(date))0 else ceil((remaining+todayNew).toDouble()/studyDays).toInt()
  val goal=if(remaining==0&&todayNew==0)0 else manualGoal?.coerceIn(1,690)?:auto
  val subjects=questions.groupBy{it.subject}.map{(s,qs)->SubjectProgress(s,qs.size,qs.count{it.id in latest},qs.count{latest[it.id]?.correct==true})}
  return Progress(questions.size,latest.size,latest.values.count{it.correct},todayNew,daily[today]?.map{it.qid}?.distinct()?.size?:0,streak,left/86400,left%86400/3600,goal,subjects,date)
 }
}
