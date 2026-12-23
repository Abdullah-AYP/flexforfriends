package me.abdullahyousuf.flexfriends.pilot;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;

import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
  private static final String HOST=Portal.HOST, HOME="https://"+HOST+"/";
  private static final int GREEN=0xff0c473f, MINT=0xffb8f29c;
  private WebView web;
  private LinearLayout tabs;
  private TextView title;
  private Button retry;
  private ProgressBar progress;
  private String helper;
  private boolean enabled=true, failed=false, clearing=false;
  private int navigation;
  private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
  private LinearLayout row(){
    LinearLayout v=new LinearLayout(this);
    v.setGravity(Gravity.CENTER_VERTICAL);
    v.setBackgroundColor(GREEN);
    return v;
  }
  private Button button(String text, View.OnClickListener action){
    Button b=new Button(this);
    b.setText(text); b.setTextSize(13); b.setAllCaps(false);
    b.setTextColor(Color.WHITE); b.setMinWidth(0); b.setMinimumWidth(0);
    b.setBackgroundResource(android.R.drawable.list_selector_background);
    b.setPadding(dp(4),0,dp(4),0); b.setOnClickListener(action);
    return b;
  }
  private void tab(String label,String path){
    Button b=button(label,v->web.loadUrl(HOME+path));
    b.setTag(path);
    tabs.addView(b,new LinearLayout.LayoutParams(0,dp(54),1));
  }
  private String readHelper() throws IOException{
    try(InputStream in=getAssets().open("friends.js");ByteArrayOutputStream out=new ByteArrayOutputStream()){
      byte[] b=new byte[8192]; int n;
      while((n=in.read(b))!=-1) out.write(b,0,n);
      return new String(out.toByteArray(),StandardCharsets.UTF_8);
    }
  }
  @Override public void onCreate(Bundle state){
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
    getWindow().setStatusBarColor(GREEN);
    getWindow().setNavigationBarColor(GREEN);
    LinearLayout root=row();
    root.setOrientation(LinearLayout.VERTICAL);
    root.setOnApplyWindowInsetsListener((v,i)->{
      v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),
          i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
      return i.consumeSystemWindowInsets();
    });
    LinearLayout head=row();
    head.setPadding(dp(14),0,dp(6),0);
    LinearLayout lines=row(); lines.setOrientation(LinearLayout.VERTICAL);
    title=new TextView(this);title.setText("FLEX for Friends");title.setTextSize(17);
    title.setTypeface(Typeface.DEFAULT_BOLD);title.setTextColor(Color.WHITE);
    TextView host=new TextView(this);host.setText(HOST+"  ·  Unofficial");
    host.setTextColor(MINT);host.setTextSize(12);
    lines.addView(title);lines.addView(host);
    head.addView(lines,new LinearLayout.LayoutParams(0,-2,1));
    head.addView(button("Reload",v->web.reload()),dp(63),dp(50));
    head.addView(button("Menu",v->menu()),dp(53),dp(50));
    root.addView(head,-1,dp(64));
    progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
    root.addView(progress,-1,dp(3));
    retry=button("Could not open FLEX. Tap to retry",v->web.loadUrl(HOME));
    retry.setVisibility(View.GONE);root.addView(retry,-1,dp(58));
    web=new WebView(this);
    root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
    tabs=row();tabs.setVisibility(View.GONE);
    tab("Home","");tab("Marks","Student/StudentMarks");
    tab("Attendance","Student/StudentAttendance");tab("GPA","Student/Transcript");
    root.addView(tabs,-1,dp(54));
    setContentView(root);
    try{helper=readHelper();}catch(IOException e){enabled=false;notice("Tools unavailable. Using plain FLEX.");}
    WebSettings s=web.getSettings();
    s.setAllowFileAccess(false);s.setAllowContentAccess(false);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    s.setJavaScriptCanOpenWindowsAutomatically(false);
    s.setDomStorageEnabled(true);s.setJavaScriptEnabled(true);
    s.setSupportZoom(true);s.setBuiltInZoomControls(true);s.setDisplayZoomControls(false);
    CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
    web.setWebChromeClient(new WebChromeClient(){
      @Override public void onProgressChanged(WebView view,int n){
        progress.setProgress(n);progress.setVisibility(n==100?View.INVISIBLE:View.VISIBLE);
      }
      @Override public void onPermissionRequest(PermissionRequest request){request.deny();}
    });
    web.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
        if(!r.isForMainFrame())return false;
        Uri uri=r.getUrl();
        if(Portal.trusted(uri.toString()))return false;
        if(r.hasGesture()&&"https".equalsIgnoreCase(uri.getScheme())&&uri.getHost()!=null){
          new AlertDialog.Builder(MainActivity.this).setTitle("Leave FLEX?")
            .setMessage("Open "+uri.getHost()+" in another app?")
            .setNegativeButton("Stay",null).setPositiveButton("Open",(d,w)->{
              try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}
              catch(ActivityNotFoundException e){notice("No browser available.");}
            }).show();
        } else notice("This sign-in or link requires an external browser.");
        return true;
      }
      @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
        if(r.isForMainFrame()&&!Portal.trusted(r.getUrl().toString()))
          return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
        return null;
      }
      @Override public void onPageStarted(WebView v,String url,Bitmap icon){
        navigation++;failed=false;retry.setVisibility(View.GONE);tabs.setVisibility(View.GONE);
        if(!Portal.trusted(url)){v.stopLoading();v.setVisibility(View.INVISIBLE);error();}
        else if(!clearing)v.setVisibility(View.VISIBLE);
      }
      @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError e){
        if(req.isForMainFrame())error();
      }
      @Override public void onReceivedHttpError(WebView v,WebResourceRequest req,WebResourceResponse res){
        if(req.isForMainFrame()&&res.getStatusCode()>=400)error();
      }
      @Override public void onPageFinished(WebView v,String url){
        if(clearing||failed||!enabled||!Portal.trusted(url)||!url.equals(v.getUrl())||v!=web)return;
        final int id=navigation;
        v.evaluateJavascript(helper,result->{
          if(id!=navigation||v!=web||clearing||failed||!enabled||!url.equals(v.getUrl()))return;
          if("true".equals(result)){
            tabs.setVisibility(View.VISIBLE);
            String path=Uri.parse(url).getPath();
            for(int i=0;i<tabs.getChildCount();i++){
              Button b=(Button)tabs.getChildAt(i);
              b.setTextColor(("/"+b.getTag()).equalsIgnoreCase(path)?MINT:Color.WHITE);
            }
          }else if(!"false".equals(result))notice("Tools unavailable. Plain FLEX is still open.");
        });
      }
    });
    web.loadUrl(HOME);
  }
  private void notice(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
  private void error(){failed=true;retry.setVisibility(View.VISIBLE);tabs.setVisibility(View.GONE);}
  private void menu(){
    String[] choices={enabled?"Use plain FLEX":"Enable friends tools","Portal home","Clear local session","About this pilot"};
    new AlertDialog.Builder(this).setTitle("FLEX for Friends").setItems(choices,(d,i)->{
      if(i==0&&helper!=null){enabled=!enabled;tabs.setVisibility(View.GONE);web.loadUrl(HOME);}
      if(i==1)web.loadUrl(HOME);
      if(i==2)new AlertDialog.Builder(this).setTitle("Clear this app's data?")
        .setMessage("Use the portal's logout first. This removes local cookies, history and cached pages.")
        .setNegativeButton("Cancel",null).setPositiveButton("Clear",(dialog,w)->{
          clearing=true; web.stopLoading();web.setVisibility(View.INVISIBLE);
          web.clearHistory();web.clearCache(true);web.clearFormData();
          WebStorage.getInstance().deleteAllData();
          CookieManager.getInstance().removeAllCookies(done->{CookieManager.getInstance().flush();recreate();});
        }).show();
      if(i==3)new AlertDialog.Builder(this).setTitle("Unofficial Android pilot")
        .setMessage("Sign in only on the FAST portal. GPA and totals are estimates. Review your answers before submitting feedback. No microphone or file access is requested.")
        .setPositiveButton("OK",null).show();
    }).show();
  }
  @Override public void onBackPressed(){
    if(!clearing && web.canGoBack()) web.goBack(); else super.onBackPressed();
  }
  @Override protected void onDestroy(){
    navigation++;
    if(web!=null){((ViewGroup)web.getParent()).removeView(web);web.destroy();web=null;}
    super.onDestroy();
  }
}
