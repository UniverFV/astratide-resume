using System;
using System.Net;
using System.Net.Sockets;
using System.IO;
using System.Text;
using System.Diagnostics;
using System.Threading;
using System.Collections.Generic;

class Astratide {
 const int Port=48151;
 static Dictionary<string,string> files=new Dictionary<string,string>();
 static void Index(string dir,string prefix){
  foreach(string path in Directory.GetFileSystemEntries(dir)){
   FileAttributes attr=File.GetAttributes(path);
   if((attr & FileAttributes.ReparsePoint)!=0) continue;
   string key=prefix+"/"+Path.GetFileName(path);
   if((attr & FileAttributes.Directory)!=0) Index(path,key);
   else files.Add(key,path);
  }
 }
 static void Serve(object arg){
  using(var client=(TcpClient)arg)try{
   client.ReceiveTimeout=3500;client.SendTimeout=10000;
   var stream=client.GetStream();
   var buf=new byte[8192];int len=0;string header="";
   while(len<buf.Length){
    int count=stream.Read(buf,len,buf.Length-len);if(count==0)return;
    len+=count;header=Encoding.ASCII.GetString(buf,0,len);
    if(header.Contains("\r\n\r\n"))break;
   }
   var parts=header.Split(' ');
   string path;
   if(parts.Length<3||parts[0]!="GET"||header.IndexOf("\r\nHost: 127.0.0.1:"+Port+"\r\n",StringComparison.OrdinalIgnoreCase)<0||!files.TryGetValue(parts[1].Split('?')[0],out path)){
    var e=Encoding.ASCII.GetBytes("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");stream.Write(e,0,e.Length);return;
   }
   string mime="application/octet-stream";
   switch(Path.GetExtension(path)){
    case ".html":mime="text/html; charset=utf-8";break;
    case ".js":case ".mjs":mime="text/javascript";break;
    case ".css":mime="text/css";break;
    case ".webmanifest":mime="application/manifest+json";break;
    case ".webp":mime="image/webp";break;
    case ".png":mime="image/png";break;
    case ".svg":mime="image/svg+xml";break;
   }
   using(var f=File.OpenRead(path)){
    var h=Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: "+mime+"\r\nContent-Length: "+f.Length+"\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n");
    stream.Write(h,0,h.Length);f.CopyTo(stream);
   }
  }catch(SocketException){}catch(IOException){}catch(UnauthorizedAccessException){}
 }
 static void Main(string[] args){
  Console.OutputEncoding=Encoding.UTF8;
  Console.WriteLine("星汐简历制作器 · Astratide Resume   v0.9.0");
  string root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"web");
  if(!Directory.Exists(root)||(File.GetAttributes(root)&FileAttributes.ReparsePoint)!=0){Console.WriteLine("请先完整解压 ZIP");Console.ReadLine();return;}
  Index(root,"");if(!files.ContainsKey("/index.html")){Console.WriteLine("Missing index.html");Console.ReadLine();return;}files["/"]=files["/index.html"];
  var listener=new TcpListener(IPAddress.Loopback,Port);
  listener.ExclusiveAddressUse=true;
  try{listener.Start();}catch(SocketException){Console.WriteLine("端口 48151 已占用。请关闭已有实例后重试。");Console.ReadLine();return;}
  string url="http://127.0.0.1:"+Port+"/";
  Console.WriteLine(url+"  保存后关闭窗口或按 Ctrl+C 退出");
  if(args.Length==0)try{Process.Start(url);}catch(Exception){Console.WriteLine("请手动打开以上网址");}
  while(true)ThreadPool.QueueUserWorkItem(Serve,listener.AcceptTcpClient());
 }
}