import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

function Layout() {
  return (
    <div className="min-h-screen bg-[#25000E]">
      <Sidebar />

      <main
        className="
          min-h-screen
          ml-0
          md:ml-[270px]
          px-4
          pb-8
          pt-20
          sm:px-6
          md:px-8
          md:pt-8
          lg:px-10
        "
      >
        <div className="mx-auto w-full max-w-[1600px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default Layout;