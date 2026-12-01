package com.gatestudylab.companion
import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.Timestamp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.Source
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeout
import org.json.*
import java.time.Instant
data class Cached(val progress:Progress,val syncedAt:Long?,val configured:Boolean,val signedIn:Boolean,val manualGoal:Int?,val revision:Int,val analytics:PremiumAnalytics)
object Repository{
 private val lock=Mutex()
 private val cacheLock=Any()
 private const val PREF="gate_private_v1"
 fun auth(c:Context):FirebaseAuth?=if(FirebaseApp.getApps(c).isNotEmpty()||FirebaseApp.initializeApp(c)!=null)FirebaseAuth.getInstance() else null
 private fun prefs(c:Context)=c.getSharedPreferences(PREF,Context.MODE_PRIVATE)
 private fun cache(c:Context,uid:String)=try{JSONObject(prefs(c).getString("cache_"+uid,"{}")?:"{}")}catch(_:Exception){JSONObject()}
 private fun questions(c:Context):List<Question> = JSONArray(c.assets.open("questions.json").bufferedReader().use{it.readText()}).let{a->(0 until a.length()).map{val q=a.getJSONObject(it);Question(q.getString("id"),q.getString("subject"),q.optString("topic","General"))}}
 fun current(c:Context):Cached=synchronized(cacheLock){
  val auth=auth(c);val uid=auth?.currentUser?.uid
  val raw=if(uid==null)JSONObject() else cache(c,uid)
  val docs=raw.optJSONObject("docs")?:JSONObject()
  val attempts=mutableListOf<Attempt>();var exam:String?=null;var revision=20
  for(key in docs.keys()){
   val d=docs.optJSONObject(key)?:continue
   when(d.optString("kind")){
    "attempt"->try{attempts.add(Attempt(d.getString("qid"),d.getString("id"),Instant.parse(d.getString("date")),d.getBoolean("correct"),d.optDouble("seconds").takeIf{it.isFinite()&&it>=0}))}catch(_:Exception){}
    "examDate"->exam=d.optString("value")
    "revisionDays"->revision=d.optInt("value",20).coerceIn(0,365)
   }
  }
  val goal=uid?.let{prefs(c).getInt("goal_"+it,0).takeIf{n->n in 1..690}}
  val bank=questions(c);val now=Instant.now();val progress=ProgressMath.calculate(bank,attempts,exam,revision,goal,now)
  Cached(progress,raw.optLong("syncedAt",0).takeIf{it>0},auth!=null,uid!=null,goal,revision,PremiumAnalytics.calculate(bank,attempts,progress,revision,now))
 }
 fun setGoal(c:Context,goal:Int?)=synchronized(cacheLock){
  val uid=auth(c)?.currentUser?.uid?:return@synchronized
  val e=prefs(c).edit();if(goal==null)e.remove("goal_"+uid) else e.putInt("goal_"+uid,goal.coerceIn(1,690));e.apply()
 }
 fun signOut(c:Context)=synchronized(cacheLock){
  val a=auth(c)?:return@synchronized;val uid=a.currentUser?.uid;a.signOut()
  if(uid!=null)prefs(c).edit().remove("cache_"+uid).remove("goal_"+uid).commit()
 }
 suspend fun sync(c:Context,full:Boolean=false):Boolean=lock.withLock{
  val uid=auth(c)?.currentUser?.uid?:return@withLock false
  val before=synchronized(cacheLock){cache(c,uid)}
  // Re-read the existing private collection once to recover timing fields omitted by v1.
  val reload=full||before.optInt("schema")<2
  val docs=if(reload)JSONObject() else before.optJSONObject("docs")?:JSONObject()
  val sec=before.optLong("seconds",0);val nano=before.optInt("nanos",0)
  val collection=FirebaseFirestore.getInstance().collection("users").document(uid).collection("progress")
  val query=if(!reload&&sec>0)collection.whereGreaterThanOrEqualTo("updatedAt",Timestamp(sec,nano))else collection
  val snapshot=withTimeout(30000L){query.get(Source.SERVER).await()}
  var newest=if(!reload&&sec>0)Timestamp(sec,nano)else Timestamp(0,0)
  for(doc in snapshot.documents){
   val stamp=doc.getTimestamp("updatedAt");if(stamp!=null&&stamp.compareTo(newest)>0)newest=stamp
   val kind=doc.getString("kind");val d=JSONObject()
   when(kind){
    "attempt"->{val a=doc.get("attempt") as? Map<*,*>?:continue;val qid=doc.getString("qid")?:continue;val id=a["id"] as? String?:continue;val date=a["date"] as? String?:continue;val correct=a["correct"] as? Boolean?:continue
      d.put("kind",kind).put("qid",qid).put("id",id).put("date",date).put("correct",correct)
      (a["seconds"] as? Number)?.toDouble()?.takeIf{it.isFinite()&&it>=0}?.let{d.put("seconds",it)}}
    "examDate"->d.put("kind",kind).put("value",doc.getString("value")?:"auto")
    "revisionDays"->d.put("kind",kind).put("value",doc.getLong("value")?:20)
    else->continue
   }
   docs.put(doc.id,d)
  }
  synchronized(cacheLock){
   if(auth(c)?.currentUser?.uid!=uid)return@synchronized false
   prefs(c).edit().putString("cache_"+uid,JSONObject().put("schema",2).put("docs",docs).put("seconds",newest.seconds).put("nanos",newest.nanoseconds).put("syncedAt",System.currentTimeMillis()).toString()).commit()
  }
 }
}
