import "./globals.css";
export const metadata={title:"小蓝书 · 三机影像工作台",description:"管理视频项目、制作节点、技能版本与三机交接。",icons:{icon:"/favicon.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="zh-CN"><body>{children}</body></html>
}
