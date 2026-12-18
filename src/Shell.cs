using System;
using System.Collections.Generic;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Accessibility;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using HWND=System.IntPtr;

static class Start {
 public static string Home=AppDomain.CurrentDomain.BaseDirectory;
 public static string Lib=Path.Combine(Home,"组件");
 public static string Page=Path.Combine(Home,"太阳系漫游.html");
 public const string PondHash="344BE20BCAA65D1FF9FEBB4D64740B22A7001BF66C5492D470FF5C4201498D36";
 public static readonly string PondDirectory=Path.GetFullPath(Path.Combine(Home,"..","清池游锦"));
 public static readonly string PondExe=Path.Combine(PondDirectory,"启动壁纸.exe");
 public static readonly string Caption="太阳系漫游";
 public static bool Test=false,Trial=false,ReturnPond;
 public static void Log(string what){if(Test||Trial)File.AppendAllText(Path.Combine(Home,"桌面验证.log"),DateTime.Now.ToString("HH:mm:ss.fff")+" "+what+Environment.NewLine);}
 public static void Problem(Exception ex){
  Log(ex.ToString());
  if(!Test&&!Trial){
   string message=ex.Message;
   if(ex.GetType().Name=="WebView2RuntimeNotFoundException"||message.IndexOf("compatible WebView2 Runtime",StringComparison.OrdinalIgnoreCase)>=0)
    message="此电脑需要 Microsoft Edge WebView2 运行时。可从微软官网下载，地址见「使用说明.txt」。\n\n也可用 Edge 或 Chrome 打开同一目录中的「太阳系漫游.html」体验互动版。";
   MessageBox.Show(message,Caption,MessageBoxButtons.OK,MessageBoxIcon.Information);
  }
 }
 public static bool KnownPond(){
  try{
   if(!File.Exists(PondExe)||!File.Exists(Path.Combine(PondDirectory,"清池游锦.html")))return false;
   using(var sh=SHA256.Create())using(var st=File.OpenRead(PondExe))
    return BitConverter.ToString(sh.ComputeHash(st)).Replace("-","")==PondHash;
  }catch{return false;}
 }
 public static void RestorePond(){
  if(!KnownPond())return;
  try{
   foreach(var p in Process.GetProcessesByName("启动壁纸"))using(p){if(SamePond(p))return;}
   using(Process.Start(new ProcessStartInfo(PondExe){UseShellExecute=false,WorkingDirectory=PondDirectory,WindowStyle=ProcessWindowStyle.Hidden})){}
  }catch(Exception e){Problem(e);}
 }
 public static bool SamePond(Process p){
  try{return !p.HasExited && String.Equals(p.MainModule.FileName,PondExe,StringComparison.OrdinalIgnoreCase);}catch{return false;}
 }
 [STAThread]static void Main(string[] args){
  AppDomain.CurrentDomain.AssemblyResolve+=delegate(object sender,ResolveEventArgs e){
   string n=new AssemblyName(e.Name).Name;
   if(n!="Microsoft.Web.WebView2.Core"&&n!="Microsoft.Web.WebView2.WinForms")return null;
   return Assembly.LoadFrom(Path.Combine(Lib,n+".dll"));
  };
  Native.SetProcessDpiAwarenessContext(new HWND(-4));
  Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);

  bool first;
  using(var mutex=new System.Threading.Mutex(true,Test?@"Local\SolarAtlasPreview_10":@"Local\SolarAtlasWallpaper_6D703A29",out first)){
   if(!first){Problem(new Exception("太阳系已在运行。左键点托盘里的土星可返回全景，右键可更改设置或退出。"));return;}
   try{Application.ThreadException+=(s,e)=>{Problem(e.Exception);Application.Exit();};Run();}
   catch(Exception e){Problem(e);}
   finally{mutex.ReleaseMutex();if(ReturnPond)RestorePond();}
  }
 }
 static void Run(){
  if(!File.Exists(Page))throw new FileNotFoundException("请完整解压文件夹，并保留「太阳系漫游.html」和「组件」文件夹。");
  CoreWebView2Environment.SetLoaderDllFolderPath(Lib);
  using(var app=new Atlas())Application.Run(app);
 }
}
static class Native {
 public static readonly HWND Z=HWND.Zero;
 [DllImport("user32.dll")]public static extern bool SetProcessDpiAwarenessContext(HWND mode);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern HWND FindWindow(string c,string n);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern HWND FindWindowEx(HWND root,HWND prev,string c,string n);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern int GetClassName(HWND hwnd,StringBuilder b,int size);
 [DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(HWND h,out uint pid);
 [DllImport("user32.dll")]public static extern HWND GetParent(HWND hwnd);
 [DllImport("user32.dll")]public static extern HWND GetWindow(HWND hwnd,int cmd);
 [DllImport("user32.dll")]public static extern int GetWindowLong(HWND hwnd,int field);
 [DllImport("user32.dll")]public static extern int SetWindowLong(HWND hwnd,int field,int value);
 [DllImport("user32.dll")]public static extern bool SetWindowPos(HWND hwnd,HWND before,int x,int y,int w,int h,int flags);
 [DllImport("user32.dll")]public static extern HWND SetParent(HWND h,HWND parent);
 [DllImport("user32.dll")]public static extern bool IsWindow(HWND hwnd);
 [DllImport("user32.dll")]public static extern bool IsWindowVisible(HWND hwnd);
 [DllImport("user32.dll")]public static extern bool IsIconic(HWND hwnd);
 [DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(HWND hwnd,uint key,byte opacity,uint flags);
 [DllImport("user32.dll")]public static extern HWND SendMessageTimeout(HWND hwnd,int msg,HWND w,HWND l,int flags,uint ms,out HWND result);
 [DllImport("user32.dll")]public static extern bool ScreenToClient(HWND hwnd,ref Point point);
 [DllImport("user32.dll")]public static extern HWND GetForegroundWindow();
 [DllImport("user32.dll")]public static extern HWND WindowFromPoint(Point point);
 [DllImport("user32.dll")]public static extern bool GetCursorPos(out Point p);
 [DllImport("user32.dll")]public static extern bool IsChild(HWND parent,HWND child);
 [DllImport("user32.dll")]public static extern bool PostMessage(HWND h,int m,HWND w,HWND l);
 [DllImport("user32.dll")]public static extern short GetAsyncKeyState(int key);
 [DllImport("oleacc.dll")]static extern int AccessibleObjectFromWindow(HWND h,uint id,ref Guid guid,[MarshalAs(UnmanagedType.Interface)] out IAccessible value);
 public static IAccessible ListClient(HWND list){IAccessible a;var guid=new Guid("618736e0-3c3d-11cf-810c-00aa00389b71");return AccessibleObjectFromWindow(list,0xfffffffc,ref guid,out a)==0?a:null;}
 [StructLayout(LayoutKind.Sequential)]public struct Rect {public int Left,Top,Right,Bottom;}
 [DllImport("user32.dll")]public static extern bool GetWindowRect(HWND hwnd,out Rect rect);
 public delegate bool Each(HWND h,HWND p);
 [DllImport("user32.dll")]public static extern bool EnumWindows(Each cb,HWND p);
 public static HWND Child(HWND p,string name){return FindWindowEx(p,Z,name,null);}
}
sealed class Atlas:Form {
 HWND shell,layer,icons,desktopList;
 bool raised,attached,covered,ready,closing,switching,desktopClicks=true,wireReady;
 WebView2 view;NotifyIcon tray;ContextMenuStrip menu;
 ToolStripMenuItem clickToggle,tour,pause,trails,labels,quiet,rate,details,other,solar,phases;
 readonly Dictionary<string,ToolStripMenuItem> modes=new Dictionary<string,ToolStripMenuItem>();
 Dictionary<int,ToolStripMenuItem> planets=new Dictionary<int,ToolStripMenuItem>();
 readonly Timer checker=new Timer{Interval=620},pointer=new Timer{Interval=26};
 Rectangle bounds;
 IAccessible listAccess;
 bool armed,buttonHeld,inside;
 Point press,lastPoint;
 long pressTime;
 string[] lastState;
 public Atlas(){
  Text=Start.Caption;StartPosition=FormStartPosition.Manual;FormBorderStyle=FormBorderStyle.None;
  ShowInTaskbar=false;BackColor=Color.FromArgb(4,7,17);AutoScaleMode=AutoScaleMode.None;
  Bounds=new Rectangle(-24000,-24000,Screen.PrimaryScreen.Bounds.Width,Screen.PrimaryScreen.Bounds.Height);
  Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
 }
 protected override bool ShowWithoutActivation {get{return true;}}
 protected override CreateParams CreateParams {get{var p=base.CreateParams;p.ExStyle|=0x08000080;return p;}}
 bool Locate(){
  shell=Native.FindWindow("Progman",null);if(shell==HWND.Zero)return false;
  icons=Native.Child(shell,"SHELLDLL_DefView");
  raised=icons!=HWND.Zero&&(Native.GetWindowLong(shell,-20)&0x00200000)!=0;
  layer=HWND.Zero;
  if(raised)layer=shell;
  else Native.EnumWindows(delegate(HWND h,HWND unused){
   HWND v=Native.Child(h,"SHELLDLL_DefView");if(v==HWND.Zero)return true;
   HWND w=Native.FindWindowEx(HWND.Zero,h,"WorkerW",null);
   while(w!=HWND.Zero&&!Native.IsWindowVisible(w))w=Native.FindWindowEx(HWND.Zero,w,"WorkerW",null);
   if(w==HWND.Zero)return true;icons=v;layer=w;return false;
  },HWND.Zero);
  if(icons!=HWND.Zero)desktopList=Native.Child(icons,"SysListView32");
  return layer!=HWND.Zero;
 }
 void FindLayer(){
  bool found=Locate();
  if(!found||(raised&&Native.Child(shell,"WorkerW")==HWND.Zero)){
   if(shell==HWND.Zero)throw new Exception("请等待 Windows 桌面加载完成。");
   HWND r;Native.SendMessageTimeout(shell,0x052c,new HWND(13),new HWND(1),2,1200,out r);
   if(!Locate())throw new Exception("未找到桌面背景层，请尝试在浏览器中查看「太阳系漫游.html」。");
  }
 }
 void Position(){
  bounds=Screen.PrimaryScreen.Bounds;Point point=bounds.Location;
  Native.ScreenToClient(layer,ref point);
  if(!Native.SetWindowPos(Handle,raised?icons:HWND.Zero,point.X,point.Y,bounds.Width,bounds.Height,0x10|0x20))throw new Exception("无法定位桌面图层。");
  if(view!=null)view.Bounds=ClientRectangle;
  Start.Log("attached size="+bounds.Size+" parent="+Native.GetParent(Handle)+" immediately under desktop icons="+(Native.GetWindow(Handle,3)==icons));
 }
 void Attach(){
  Native.SetWindowLong(Handle,-16,(Native.GetWindowLong(Handle,-16)&0x7fffffff)|0x40000000);
  if(raised){
   Native.SetWindowLong(Handle,-20,Native.GetWindowLong(Handle,-20)|0x80000);
   Native.SetLayeredWindowAttributes(Handle,0,255,2);
  }
  Native.SetParent(Handle,layer);
  if(Native.GetParent(Handle)!=layer)throw new Exception("无法在图标下方打开壁纸，请使用普通用户权限运行。");
  Position();attached=true;
 }
 // Only the signed-off local sibling, identified by file hash, process path and
 // parent window, can be closed. Do this after the new page has rendered a frame.
 async Task<bool> RelievePond(){
  if(!Start.KnownPond())return true;
  foreach(var p in Process.GetProcessesByName("启动壁纸"))using(p){
   if(!Start.SamePond(p))continue;
   HWND h=Native.GetWindow(layer,5);
   while(h!=HWND.Zero){
    uint id;Native.GetWindowThreadProcessId(h,out id);
    if(id==p.Id){
     var name=new StringBuilder(180);Native.GetClassName(h,name,name.Capacity);
     if(name.ToString().StartsWith("WindowsForms10.Window.",StringComparison.Ordinal))break;
    }
    h=Native.GetWindow(h,2);
   }
   if(h==HWND.Zero)throw new Exception("清池游锦还没有完成启动。请稍后重试，或先从托盘退出锦鲤壁纸。");
   uint check;Native.GetWindowThreadProcessId(h,out check);
   if(check!=p.Id||!Start.SamePond(p)||!Native.PostMessage(h,0x10,HWND.Zero,HWND.Zero))throw new Exception("未能切换壁纸，已保留清池游锦。");
   for(int k=0;k<50&&!p.HasExited;k++)await Task.Delay(110);
   if(!p.HasExited)throw new Exception("请先从托盘退出清池游锦，再启动太阳系。");
   Start.ReturnPond=true;
  }
  return true;
 }
 void Send(string value){
  if(!closing&&wireReady&&view!=null&&view.CoreWebView2!=null)view.CoreWebView2.PostWebMessageAsString(value);
 }
 // Only check the Explorer desktop's own client. No message hooks, keyboard
 // listeners, remote process buffers or synthetic mouse clicks are used.
 bool Empty(Point p){
  if(desktopList==HWND.Zero||!Native.IsWindowVisible(desktopList))return true;
  try{
   if(listAccess==null)listAccess=Native.ListClient(desktopList);
   if(listAccess==null)return false;
   object item=listAccess.accHitTest(p.X,p.Y);
   if(item is int)return (int)item==0;
   return Object.ReferenceEquals(item,listAccess);
  }catch{listAccess=null;return false;}
 }
 bool DeskSurface(Point p){
  if(!bounds.Contains(p))return false;
  var w=Native.WindowFromPoint(p);
  return w!=HWND.Zero&&(w==icons||w==desktopList||w==layer||w==shell||w==Handle||Native.IsChild(Handle,w));
 }
 string At(string action,Point p){
  return action+"|"+((p.X-bounds.Left)/(double)bounds.Width).ToString("R",CultureInfo.InvariantCulture)+"|"+((p.Y-bounds.Top)/(double)bounds.Height).ToString("R",CultureInfo.InvariantCulture);
 }
 void Forget(){
  if(inside){inside=false;Send("leave");}
  armed=buttonHeld=false;
 }
 void Motion(Point pt,bool down,bool over){
  if(!over){Forget();return;}
  bool changed=!inside||pt!=lastPoint;
  if(!inside){
   inside=true;
   // A drag started over a file or window is never treated as a wallpaper tap.
   if(down)buttonHeld=true;
  }
  if(changed&&!down)Send(At("over",pt));
  lastPoint=pt;
  if(down&&!buttonHeld){
   press=pt;pressTime=Stopwatch.GetTimestamp();armed=Empty(pt);
  }
  if(armed&&(Math.Abs(pt.X-press.X)>5||Math.Abs(pt.Y-press.Y)>5))armed=false;
  if(!down&&buttonHeld){
   if(armed&&Stopwatch.GetTimestamp()-pressTime<Stopwatch.Frequency*0.65&&Empty(pt))Send(At("tap",pt));
   armed=false;
  }
  buttonHeld=down;
 }
 void OnMouseTimer(object sender,EventArgs e){
  if(closing||!attached||!desktopClicks||covered||switching||(menu!=null&&menu.Visible)){Forget();return;}
  Point p;
  if(!Native.GetCursorPos(out p)||!DeskSurface(p)){Forget();pointer.Interval=65;return;}
  pointer.Interval=15;
  var down=(Native.GetAsyncKeyState(SystemInformation.MouseButtonsSwapped?2:1)&0x8000)!=0;
  Motion(p,down,true);
 }

 void ApplyState(){
  if(menu==null||lastState==null)return;
  var s=lastState;
  pause.Text=s[1]=="1"?"继续运动":"暂停运动";
  tour.Text=s[2]=="1"?"停止巡游":"自动巡游";
  quiet.Checked=s[3]=="1";labels.Checked=s[4]=="1";trails.Checked=s[5]=="1";
  rate.Text="切换速度　"+s[7]+"×";
  details.Enabled=s[6]!="-1";
  solar.Text=s[8]=="eclipse"?"结束日全食演示":"日全食演示";phases.Visible=s[8]=="eclipse";
  foreach(var mode in modes)mode.Value.Checked=details.Enabled&&mode.Key==s[8];
  other.Enabled=details.Enabled&&s[8]=="size";
  foreach(var pair in planets)pair.Value.Checked=pair.Key.ToString()==s[6];
 }
 ToolStripMenuItem ActionItem(string text,string message){
  return new ToolStripMenuItem(text,null,(s,e)=>Send(message));
 }
 void SetupTray(){
  menu=new ContextMenuStrip();menu.ShowCheckMargin=false;menu.ShowImageMargin=true;
  menu.Items.Add(ActionItem("太阳系全景","goto|-1"));
  var dest=new ToolStripMenuItem("选择天体");
  var names=new[]{"太阳","水星","金星","地球","火星","木星","土星","天王星","海王星","月球"};
  foreach(int id in new[]{0,1,2,3,9,4,5,6,7,8}){
   var item=ActionItem(names[id],"goto|"+id);planets.Add(id,item);dest.DropDownItems.Add(item);
  }
  menu.Items.Add(dest);
  details=new ToolStripMenuItem("当前天体");
  string[] titles={"概览","专属动画","内部构造","大小对比"};
  string[] tabs={"info","feature","core","size"};
  for(int i=0;i<tabs.Length;i++){
   ToolStripMenuItem action=ActionItem(titles[i],"tab|"+tabs[i]);
   modes.Add(tabs[i],action);details.DropDownItems.Add(action);
  }
  details.DropDownItems.Add(new ToolStripSeparator());
  details.DropDownItems.Add(other=ActionItem("下一个对照天体","reference"));
  menu.Items.Add(details);
  menu.Items.Add(solar=ActionItem("日全食演示","eclipse"));
  menu.Items.Add(phases=new ToolStripMenuItem("日食阶段"));
  var points=new[]{"初亏","食既","食甚","生光","复圆"};
  for(int k=0;k<points.Length;k++)phases.DropDownItems.Add(ActionItem(points[k],"contact|"+k));
  menu.Items.Add(tour=ActionItem("自动巡游","tour"));
  menu.Items.Add(pause=ActionItem("暂停运动","pause"));
  menu.Items.Add(rate=ActionItem("切换速度","speed"));
  menu.Items.Add(new ToolStripSeparator());
  menu.Items.Add(quiet=ActionItem("纯净画面","clean"));
  menu.Items.Add(labels=ActionItem("天体名称","labels"));
  menu.Items.Add(trails=ActionItem("轨道线","trails"));
  clickToggle=new ToolStripMenuItem("响应桌面点击",null,(s,e)=>{
   desktopClicks=!desktopClicks;clickToggle.Checked=desktopClicks;Forget();
   if(desktopClicks)pointer.Start();else pointer.Stop();
  });
  clickToggle.Checked=desktopClicks;menu.Items.Add(clickToggle);
  menu.Items.Add(ActionItem("恢复默认视角与设置","reset"));
  menu.Items.Add(ActionItem("操作与图鉴说明","help"));
  menu.Items.Add("打开互动预览",null,(s,e)=>{try{Process.Start(new ProcessStartInfo(Start.Page){UseShellExecute=true});}catch(Exception ex){Start.Problem(ex);}});
  menu.Items.Add(new ToolStripSeparator());
  if(Start.KnownPond())menu.Items.Add("切回清池游锦",null,(s,e)=>{
   if(!Start.KnownPond()){Start.Problem(new Exception("原来的清池游锦文件夹已移动或更改。"));return;}
   switching=true;Start.ReturnPond=true;Close();
  });
  menu.Items.Add("退出太阳系",null,(s,e)=>Close());ApplyState();
  tray=new NotifyIcon{Icon=Icon,Text="太阳系漫游 · 左键返回全景，右键打开菜单",ContextMenuStrip=menu,Visible=true};
  tray.MouseClick+=(s,e)=>{if(e.Button==MouseButtons.Left)Send("goto|-1");};
 }
 bool IsCovered(){
  HWND f=Native.GetForegroundWindow();Native.Rect r;
  if(f==HWND.Zero||f==layer||f==shell||f==Handle||f==icons||Native.IsIconic(f)||!Native.GetWindowRect(f,out r))return false;
  Rectangle b=Screen.PrimaryScreen.WorkingArea;
  return r.Left<=b.Left&&r.Top<=b.Top&&r.Right>=b.Right&&r.Bottom>=b.Bottom;
 }
 void Check(object s,EventArgs e){
  if(!attached||closing||switching)return;
  if(!Native.IsWindow(layer)||!Native.IsWindow(icons)||Native.GetParent(Handle)!=layer){Close();return;}
  if(raised&&Native.GetWindow(Handle,3)!=icons){
   // If the owner has manually reopened the other wallpaper, yield the layer.
   HWND previous=Native.GetWindow(Handle,3);uint id;Native.GetWindowThreadProcessId(previous,out id);
   try{using(var proc=Process.GetProcessById((int)id))if(Start.SamePond(proc)){Close();return;}}catch{}
   Position();
  }
  if(bounds!=Screen.PrimaryScreen.Bounds)Position();
  if(!Native.IsWindow(desktopList)){desktopList=Native.Child(icons,"SysListView32");listAccess=null;}
  bool hide=IsCovered();
  if(covered!=hide){
   covered=hide;
   if(hide){Forget();pointer.Stop();}
   else if(desktopClicks)pointer.Start();
   Send(hide?"hidden":"visible");
  }
 }
 async Task Launch(){
  FindLayer();bounds=Screen.PrimaryScreen.Bounds;
  if(Start.Test){await SelfTest();return;}
  if(attached){Send(covered?"hidden":"visible");return;}
  switching=true;await RelievePond();Attach();SetupTray();
  pointer.Tick+=OnMouseTimer;checker.Tick+=Check;checker.Start();pointer.Start();
  switching=false;Start.ReturnPond=false;Check(null,EventArgs.Empty);
  if(Start.Trial){await Task.Delay(1600);Send("status");}
 }
 async Task SelfTest(){
  // The test stays outside the visible area. Hit-test only the desktop list's
  // background vs. children. Never synthesize clicks on the system desktop.
  int free=0,iconsFound=0,points=0;
  for(int y=15;y<bounds.Height-70;y+=64)for(int x=25;x<bounds.Width;x+=83){
   points++;if(Empty(new Point(x,y)))free++;else iconsFound++;
  }
  Start.Log("list test "+points+" positions, background="+free+" non-background="+iconsFound);
  await Task.Delay(570);Send("status");await Task.Delay(260);
  using(var f=new FileStream(Path.Combine(Start.Home,"atlas-test.png"),FileMode.Create))await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
  Point loc=new Point(bounds.Left+(int)(bounds.Width*.499),bounds.Top+(int)(bounds.Height*.458));
  Start.Log("center available="+Empty(loc));
  Motion(loc,false,true);Motion(loc,true,true);Motion(loc,false,true);
  await Task.Delay(1600);Send("status");
  Send("goto|3");await Task.Delay(2620);Send("status");Send("tab|feature");await Task.Delay(1780);Send("status");
  using(var f=new FileStream(Path.Combine(Start.Home,"atlas-earth.png"),FileMode.Create))await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
  Send("pause");await Task.Delay(350);Send("status");await Task.Delay(520);Send("status");
  Send("tab|size");await Task.Delay(1180);Send("status");
  using(var f=new FileStream(Path.Combine(Start.Home,"atlas-scale.png"),FileMode.Create))await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
  Send("reference");await Task.Delay(900);Send("status");
  Send("tab|core");await Task.Delay(1340);Send("status");Send("pause");
  Send("goto|-1");await Task.Delay(1230);Send("status");await Task.Delay(330);
  Send("eclipse");await Task.Delay(1550);Send("contact|3");await Task.Delay(1130);Send("status");
  using(var f=new FileStream(Path.Combine(Start.Home,"atlas-eclipse.png"),FileMode.Create))await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
  Send("goto|-1");await Task.Delay(1130);Send("status");
  Send("tour");await Task.Delay(1530);Send("status");Send("tour");Send("goto|-1");await Task.Delay(950);
  Send("clean");await Task.Delay(800);Send("status");Send("clean");
  Send("hidden");await Task.Delay(300);Send("status");await Task.Delay(500);Send("status");Send("visible");await Task.Delay(800);Send("status");await Task.Delay(420);
  Start.Log("test complete");Close();
 }
 protected override async void OnShown(EventArgs evt){
  base.OnShown(evt);
  try{
   string cache=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LocalSolarAtlas",Start.Test?"PreviewChecks":"WebView");
   var opts=new CoreWebView2EnvironmentOptions();
   opts.AdditionalBrowserArguments="--disable-features=CalculateNativeWinOcclusion --disable-backgrounding-occluded-windows";
   var env=await CoreWebView2Environment.CreateAsync(null,cache,opts);if(closing)return;
   view=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=BackColor,TabStop=false,AllowExternalDrop=false};
   Controls.Add(view);await view.EnsureCoreWebView2Async(env);if(closing)return;
   var core=view.CoreWebView2;var cfg=core.Settings;
   cfg.AreDefaultContextMenusEnabled=false;cfg.AreDevToolsEnabled=false;cfg.AreBrowserAcceleratorKeysEnabled=false;
   cfg.IsZoomControlEnabled=false;cfg.IsStatusBarEnabled=false;cfg.AreHostObjectsAllowed=false;
   core.NewWindowRequested+=(s,e)=>{e.Handled=true;};
   var file=new Uri(Start.Page);
   core.NavigationStarting+=(s,e)=>{if(new Uri(e.Uri)!=file)e.Cancel=true;};
   core.NavigationCompleted+=(s,e)=>{Start.Log("page "+e.IsSuccess+" "+e.WebErrorStatus);if(!e.IsSuccess&&!closing){Start.Problem(new Exception("未能载入「太阳系漫游.html」，请重新解压到本地文件夹。"));Close();}};
   core.WebMessageReceived+=async (s,e)=>{
    if(closing||new Uri(e.Source)!=file)return;
    try{
     string m=e.TryGetWebMessageAsString();Start.Log(m);
     if(m=="ready"){
      wireReady=ready=true;
      await Launch();
     }else if(m.StartsWith("state|",StringComparison.Ordinal)){
      var info=m.Split('|');if(info.Length==9){lastState=info;ApplyState();}
     }else if(m=="error"){
      Start.Problem(new Exception("浏览器未能绘制太阳系。请检查 WebView2 运行时和图形加速，或用 Edge 打开互动预览。"));Close();
     }
    }catch(Exception ex){if(!closing){Start.Problem(ex);Close();}}
   };
   core.Navigate(file.AbsoluteUri);
   await Task.Delay(25000);if(!closing&&!ready){Start.Problem(new Exception("载入时间过长。请用 Edge 打开「太阳系漫游.html」进行检查。"));Close();}
  }catch(Exception ex){if(!closing){Start.Problem(ex);Close();}}
 }
 protected override void OnFormClosing(FormClosingEventArgs e){
  closing=true;checker.Stop();pointer.Stop();
  if(tray!=null){tray.Visible=false;tray.Dispose();}if(menu!=null)menu.Dispose();
  if(listAccess!=null&&Marshal.IsComObject(listAccess))Marshal.ReleaseComObject(listAccess);listAccess=null;
  if(view!=null)view.Dispose();
  Start.Log("closed");base.OnFormClosing(e);
 }
}