package com.gatestudylab.companion
import android.app.PendingIntent
import android.appwidget.*
import android.content.*
import android.graphics.*
import android.view.View
import android.widget.RemoteViews
import androidx.work.*
import java.time.Instant
import java.time.format.DateTimeFormatter
import java.util.concurrent.TimeUnit
object WidgetRefresh{
 fun schedule(c:Context){WorkManager.getInstance(c).enqueueUniquePeriodicWork("gate_periodic",ExistingPeriodicWorkPolicy.KEEP,PeriodicWorkRequestBuilder<SyncWorker>(15,TimeUnit.MINUTES).build())}
 fun request(c:Context){WorkManager.getInstance(c).enqueueUniqueWork("gate_refresh",ExistingWorkPolicy.KEEP,OneTimeWorkRequestBuilder<SyncWorker>().build())}
 fun cancel(c:Context){WorkManager.getInstance(c).cancelUniqueWork("gate_periodic");WorkManager.getInstance(c).cancelUniqueWork("gate_refresh")}
}
class SyncWorker(c:Context,p:WorkerParameters):CoroutineWorker(c,p){
 override suspend fun doWork():Result{
  WidgetRenderer.updateAll(applicationContext)
  if(Repository.auth(applicationContext)?.currentUser==null)return Result.success()
  return try{val ok=Repository.sync(applicationContext);WidgetRenderer.updateAll(applicationContext);if(ok)Result.success() else Result.retry()}
  catch(e:kotlinx.coroutines.CancellationException){throw e}
  catch(_:Exception){WidgetRenderer.updateAll(applicationContext);Result.retry()}
 }
}
abstract class GateWidget:AppWidgetProvider(){
 override fun onUpdate(c:Context,m:AppWidgetManager,ids:IntArray){WidgetRenderer.updateAll(c);if(Repository.auth(c)?.currentUser!=null){WidgetRefresh.schedule(c);WidgetRefresh.request(c)}}
 override fun onReceive(c:Context,i:Intent){super.onReceive(c,i);if(i.action=="com.gatestudylab.companion.REFRESH"){WidgetRenderer.updateAll(c);WidgetRefresh.request(c)}}
 override fun onAppWidgetOptionsChanged(c:Context,m:AppWidgetManager,id:Int,options:android.os.Bundle){WidgetRenderer.updateAll(c)}
}
class DashboardWidget:GateWidget()
class DailyWidget:GateWidget()
class CountdownWidget:GateWidget()
class SubjectsWidget:GateWidget()
object WidgetRenderer{
 private val widgets=listOf(DashboardWidget::class.java to R.layout.widget_dashboard,DailyWidget::class.java to R.layout.widget_daily,CountdownWidget::class.java to R.layout.widget_countdown,SubjectsWidget::class.java to R.layout.widget_subjects)
 private val subjectIds=intArrayOf(R.id.subject_0,R.id.subject_1,R.id.subject_2,R.id.subject_3,R.id.subject_4,R.id.subject_5,R.id.subject_6,R.id.subject_7,R.id.subject_8,R.id.subject_9,R.id.subject_10,R.id.subject_11,R.id.subject_12)
 private fun ring(c:Context,n:Int):Bitmap{
  val b=Bitmap.createBitmap(180,180,Bitmap.Config.ARGB_8888);val canvas=Canvas(b);val paint=Paint(Paint.ANTI_ALIAS_FLAG).apply{style=Paint.Style.STROKE;strokeWidth=14f;strokeCap=Paint.Cap.ROUND}
  paint.color=c.getColor(R.color.track);val box=RectF(14f,14f,166f,166f);canvas.drawArc(box,0f,360f,false,paint)
  paint.color=c.getColor(R.color.green);canvas.drawArc(box,-90f,n.coerceIn(0,100)*3.6f,false,paint)
  paint.style=Paint.Style.FILL;paint.color=c.getColor(R.color.ink);paint.textAlign=Paint.Align.CENTER;paint.textSize=42f;paint.typeface=Typeface.DEFAULT_BOLD
  canvas.drawText("${n}%",90f,105f,paint);return b
 }
 fun stamp(s:Cached):String=when{!s.configured->"Firebase setup required";!s.signedIn->"Tap to sign in";s.syncedAt==null->"Waiting for first sync";else->"Synced "+DateTimeFormatter.ofPattern("dd MMM HH:mm").withZone(ProgressMath.ist).format(Instant.ofEpochMilli(s.syncedAt))+" IST"}
 private fun short(s:String)=when(s){"Theory of Computation"->"TOC";"Computer Organization & Architecture"->"COA";"Computer Networks"->"Networks";"Database Management Systems"->"DBMS";"Operating Systems"->"OS";"Engineering Mathematics"->"Engg Maths";"Discrete Mathematics"->"Discrete Maths";"General Aptitude"->"Aptitude";else->s}
 fun updateAll(c:Context){
  val m=AppWidgetManager.getInstance(c);val s=Repository.current(c);val p=s.progress;val ready=s.signedIn&&s.syncedAt!=null
  for((cls,layout)in widgets){
   val ids=m.getAppWidgetIds(ComponentName(c,cls));if(ids.isEmpty())continue
   val v=RemoteViews(c.packageName,layout)
   v.setOnClickPendingIntent(R.id.widget_root,PendingIntent.getActivity(c,0,Intent(c,MainActivity::class.java),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
   v.setOnClickPendingIntent(R.id.refresh,PendingIntent.getBroadcast(c,layout,Intent(c,cls).setAction("com.gatestudylab.companion.REFRESH"),PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
   v.setTextViewText(R.id.sync_status,stamp(s))
   when(layout){
    R.layout.widget_dashboard->{
     v.setTextViewText(R.id.countdown,"${p.daysLeft} days · ${p.hoursLeft}h left")
     v.setTextViewText(R.id.primary,if(ready)"${p.attempted} / ${p.total} attempted" else "— / ${p.total} attempted")
     v.setTextViewText(R.id.secondary,if(ready)"${p.remaining} remaining · ${p.correct} correct" else "Progress not synced")
     v.setTextViewText(R.id.goal,if(ready)"Today: ${p.todayNew} / ${p.goal} new" else "Daily target —")
     v.setTextViewText(R.id.metrics,if(ready)"Accuracy ${p.accuracy?.let{"${it}%"}?:"—"} · Streak ${p.streak}d" else "Accuracy — · Streak —")
     v.setViewVisibility(R.id.ring,if(ready)View.VISIBLE else View.GONE);if(ready)v.setImageViewBitmap(R.id.ring,ring(c,p.percent))
    }
    R.layout.widget_daily->{
     v.setTextViewText(R.id.primary,if(ready)"${p.todayNew} / ${p.goal}" else "— / —")
     v.setTextViewText(R.id.goal,if(!ready)"Waiting for sync" else if(p.dailyLeft==0)"Target reached" else "${p.dailyLeft} more to reach goal")
     v.setViewVisibility(R.id.ring,if(ready)View.VISIBLE else View.GONE);if(ready)v.setImageViewBitmap(R.id.ring,ring(c,p.dailyPercent))
    }
    R.layout.widget_countdown->{v.setTextViewText(R.id.primary,p.daysLeft.toString());v.setTextViewText(R.id.goal,"+ ${p.hoursLeft} hours")}
    R.layout.widget_subjects->{
     v.setTextViewText(R.id.primary,if(ready)"${p.remaining} questions remaining" else "Waiting for sync")
     p.subjects.forEachIndexed{i,q->if(i<subjectIds.size)v.setTextViewText(subjectIds[i],if(ready)"${short(q.subject)}  ${q.attempted}/${q.total} · ${q.total-q.attempted} left" else short(q.subject)+" —")}
    }
   }
   m.updateAppWidget(ids,v)
  }
  PremiumWidgetRenderer.updateAll(c,s)
 }
}
