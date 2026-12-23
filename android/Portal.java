package me.abdullahyousuf.flexfriends.pilot;

import java.net.URI;

final class Portal {
  static final String HOST="flexstudent.nu.edu.pk";
  static boolean trusted(String url){
    try {
      URI u=URI.create(url);
      String h=u.getRawAuthority();
      return "https".equalsIgnoreCase(u.getScheme()) && HOST.equalsIgnoreCase(u.getHost())
          && (HOST.equalsIgnoreCase(h)||(HOST+":443").equalsIgnoreCase(h));
    } catch(Exception e){return false;}
  }
}
