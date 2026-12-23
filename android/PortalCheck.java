package me.abdullahyousuf.flexfriends.pilot;

public final class PortalCheck {
  public static void main(String[] args) {
    for(String url:new String[]{"https://flexstudent.nu.edu.pk/","https://flexstudent.nu.edu.pk:443/Student/Transcript","https://FLEXSTUDENT.nu.edu.pk/Login"}) {
      if(!Portal.trusted(url))throw new AssertionError(url);
    }
    for(String url:new String[]{null,"","about:blank","http://flexstudent.nu.edu.pk/","https://flexstudent.nu.edu.pk.example.org/",
        "https://other.example@flexstudent.nu.edu.pk/","https://flexstudent.nu.edu.pk@elsewhere.example/","https://flexstudent.nu.edu.pk:8443/",
        "file:///android_asset/friends.js","data:text/html,sample","https://example.org/?q=flexstudent.nu.edu.pk"}) {
      if(Portal.trusted(url))throw new AssertionError(url);
    }
    System.out.println("Portal URL checks passed.");
  }
}
