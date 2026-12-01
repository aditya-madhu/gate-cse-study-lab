package com.gatestudylab.companion
import android.os.Bundle
import android.content.Intent
import android.net.Uri
import android.graphics.Typeface
import android.view.ViewGroup
import android.widget.*
import android.text.InputType
import androidx.activity.ComponentActivity
import androidx.credentials.*
import androidx.lifecycle.lifecycleScope
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.auth.GoogleAuthProvider
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
class MainActivity:ComponentActivity(){
 private lateinit var body:LinearLayout
 private var busy=false
 private var message=""
 private val website="https://aditya-madhu.github.io/gate-cse-study-lab/"
 private fun dp(n:Int)=(n*resources.displayMetrics.density).toInt()
 override fun onCreate(savedInstanceState:Bundle?){
  super.onCreate(savedInstanceState)
  val scroll=ScrollView(this)
  body=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(dp(20),dp(24),dp(20),dp(24));setBackgroundColor(getColor(R.color.bg))}
  scroll.addView(body);setContentView(scroll);render()
 }
 override fun onResume(){super.onResume();render();if(Repository.auth(this)?.currentUser!=null&&!busy){WidgetRefresh.schedule(this);refresh(false)}}
 private fun text(s:String,size:Float=15f,color:Int=R.color.ink,bold:Boolean=false):TextView=TextView(this).apply{text=s;textSize=size;setTextColor(getColor(color));if(bold)setTypeface(typeface,Typeface.BOLD);setPadding(0,dp(5),0,dp(5));body.addView(this)}
 private fun button(s:String,action:()->Unit):Button=Button(this).apply{text=s;isAllCaps=false;isEnabled=!busy;setOnClickListener{action()};body.addView(this)}
 private fun bar(n:Int){body.addView(ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal).apply{max=100;progress=n.coerceIn(0,100);layoutParams=LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,dp(9))})}
 private fun render(){
  if(!::body.isInitialized)return
  body.removeAllViews()
  val s=Repository.current(this);val p=s.progress
  text("GATE STUDY LAB",12f,R.color.blue,true);text("Your preparation dashboard",25f,R.color.ink,true)
  text("${p.daysLeft} days · ${p.hoursLeft} hours left",30f,R.color.red,true);text("Target: ${p.date} · IST",12f,R.color.muted)
  text(WidgetRenderer.stamp(s),12f,R.color.muted);if(message.isNotBlank())text(message,13f,R.color.muted)
  if(!s.configured)text("Firebase configuration missing. Follow the repository setup guide. Countdown works offline; account progress is unavailable.")
  else if(!s.signedIn){text("Sign in with the same Google account as your website.");button("Sign in with Google"){signIn()}}
  else{
   text(Repository.auth(this)?.currentUser?.displayName?:"Google account",15f,R.color.ink,true)
   if(s.syncedAt==null)text("No server snapshot yet. Connect to the internet and refresh.")
   else{
    text("${p.attempted} of ${p.total} attempted · ${p.remaining} left",20f,R.color.ink,true);bar(p.percent)
    text("${p.correct} currently correct · Accuracy ${p.accuracy?.let{"${it}%"}?:"—"}")
    text("Daily target",20f,R.color.ink,true);text("${p.todayNew} / ${p.goal} new · ${p.dailyLeft} remaining",22f,R.color.green,true);bar(p.dailyPercent)
    text("${p.todayUnique} unique questions today · ${p.streak} day streak")
    text("Automatic target follows the website's ${s.revision}-day revision buffer. Manual target is local to this device.",12f,R.color.muted)
    val input=EditText(this).apply{hint="Manual daily goal (1–690)";inputType=InputType.TYPE_CLASS_NUMBER;setSingleLine(true);s.manualGoal?.let{setText(it.toString())};setTextColor(getColor(R.color.ink));setHintTextColor(getColor(R.color.muted));isEnabled=!busy;body.addView(this)}
    button("Save manual target"){val n=input.text.toString().toIntOrNull();if(n==null||n !in 1..690)input.error="Enter 1–690" else {Repository.setGoal(this,n);WidgetRenderer.updateAll(this);render()}}
    button("Use automatic target"){Repository.setGoal(this,null);WidgetRenderer.updateAll(this);render()}
    text("Subject-wise progress",20f,R.color.ink,true)
    p.subjects.forEach{q->text("${q.subject} · ${q.attempted}/${q.total} · ${q.total-q.attempted} left",14f);bar(if(q.total==0)0 else q.attempted*100/q.total)}
   }
   button(if(busy)"Syncing…" else "Refresh progress"){refresh(false)};button("Full resync"){refresh(true)}
   button("Sign out and clear cache"){Repository.signOut(this);WidgetRefresh.cancel(this);WidgetRenderer.updateAll(this);message="Signed out. Cached progress cleared.";render();lifecycleScope.launch{try{CredentialManager.create(this@MainActivity).clearCredentialState(ClearCredentialStateRequest())}catch(_:Exception){}}}
  }
  text("Home-screen widgets",20f,R.color.ink,true)
  text("Long-press home screen → Widgets → GATE Study Lab. Choose any of the 16 widgets, including 12 premium designs. Resize in the launcher. Premium widgets open interactive charts when tapped. Use the gear to change the theme and accent; ↻ refreshes.")
  button("Continue studying on website"){startActivity(Intent(Intent.ACTION_VIEW,Uri.parse(website)))}
  text("Sync is best-effort every 15 minutes. Offline data may be stale. Original widgets follow the Android system theme. Customize each premium widget from its gear.",12f,R.color.muted)
 }
 private fun refresh(full:Boolean){
  if(busy)return;busy=true;message="Synchronizing…";render()
  lifecycleScope.launch{
   try{message=if(Repository.sync(this@MainActivity,full))"Progress up to date." else "No progress saved. Check sign-in."}
   catch(e:kotlinx.coroutines.CancellationException){throw e}
   catch(_:Exception){message="Sync unavailable. Showing last saved progress, if available. Check internet and Firebase rules."}
   finally{busy=false;WidgetRenderer.updateAll(this@MainActivity);render()}
  }
 }
 private fun signIn(){
  if(busy)return
  val id=resources.getIdentifier("default_web_client_id","string",packageName)
  if(id==0){message="Missing Google OAuth client ID. Register the signing SHA-1 and download updated google-services.json.";render();return}
  busy=true;render()
  lifecycleScope.launch{
   var success=false
   try{
    val option=GetGoogleIdOption.Builder().setFilterByAuthorizedAccounts(false).setServerClientId(getString(id)).setAutoSelectEnabled(false).build()
    val request=GetCredentialRequest.Builder().addCredentialOption(option).build()
    val result=CredentialManager.create(this@MainActivity).getCredential(this@MainActivity,request)
    val credential=result.credential
    if(credential !is CustomCredential||credential.type!=GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL)error("Unsupported credential")
    val token=GoogleIdTokenCredential.createFrom(credential.data).idToken
    Repository.auth(this@MainActivity)!!.signInWithCredential(GoogleAuthProvider.getCredential(token,null)).await()
    success=true;message="Signed in.";WidgetRefresh.schedule(this@MainActivity)
   }catch(e:kotlinx.coroutines.CancellationException){throw e}
   catch(_:Exception){message="Google sign-in did not complete. Check package name, SHA-1 and updated Firebase configuration."}
   finally{busy=false;WidgetRenderer.updateAll(this@MainActivity);render()}
   if(success)refresh(false)
  }
 }
}
