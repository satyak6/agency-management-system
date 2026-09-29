import { useState } from "react";

import {
  LayoutDashboard,
  Users,
  UserPlus,
  Video,
  CheckSquare,
  Wallet,
  UserCog,
  BookOpen,
  LogOut,
  X,
  Menu,
} from "lucide-react";

import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navigation = [
  {
    name: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
    roles: ["ADMIN"],
  },
  {
    name: "Clients",
    path: "/clients",
    icon: Users,
    roles: ["ADMIN", "EDITOR"],
  },
  {
    name: "Leads",
    path: "/leads",
    icon: UserPlus,
    roles: ["ADMIN"],
  },
  {
    name: "Content",
    path: "/content",
    icon: Video,
    roles: ["ADMIN", "EDITOR"],
  },
  {
    name: "Tasks",
    path: "/tasks",
    icon: CheckSquare,
    roles: ["ADMIN"],
  },
  {
    name: "Finance",
    path: "/payments",
    icon: Wallet,
    roles: ["ADMIN"],
  },
  {
    name: "Team",
    path: "/team",
    icon: UserCog,
    roles: ["ADMIN"],
  },
  {
    name: "SOPs",
    path: "/sops",
    icon: BookOpen,
    roles: ["ADMIN"],
  },
];

function Sidebar() {
  const {
    user,
    profile,
    role,
    logout,
  } = useAuth();

  const [isOpen, setIsOpen] = useState(false);

  const closeSidebar = () => {
    setIsOpen(false);
  };

  return (
    <>
      {/* MOBILE OVERLAY */}
      {isOpen && (
        <button
          type="button"
          onClick={closeSidebar}
          aria-label="Close sidebar"
          className="
            fixed inset-0 z-40
            bg-[#130007]/70
            backdrop-blur-[1px]
            md:hidden
          "
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`
          fixed left-0 top-0 z-50
          flex h-screen w-[270px] flex-col
          bg-[#25000E]
          text-[#F8F3E7]
          shadow-xl
          transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0
        `}
      >
        {/* BRAND */}
        <div className="flex items-center justify-between border-b border-[#4B011D] px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F8F3E7]">
              <span className="text-lg font-bold text-[#70012B]">
                A
              </span>
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-wide text-[#FFFFFF]">
                Agency
              </h1>

              <p className="truncate text-[11px] text-[#D9BFC3]">
                Management System
              </p>
            </div>
          </div>

          {/* MOBILE CLOSE */}
          <button
            type="button"
            onClick={closeSidebar}
            className="
              rounded-lg p-2
              text-[#D9BFC3]
              transition
              hover:bg-[#4B011D]
              hover:text-[#FFFFFF]
              md:hidden
            "
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#D9BFC3]">
            Workspace
          </p>

          <div className="space-y-1">
            {navigation
              .filter((item) =>
                item.roles.includes(role)
              )
              .map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={closeSidebar}
                    end={item.path === "/"}
                    className={({ isActive }) =>
                      `
                        flex items-center gap-3
                        rounded-xl px-3 py-2.5
                        text-sm
                        transition-all duration-200
                        ${
                          isActive
                            ? "bg-[#70012B] font-semibold text-[#FFFFFF] shadow-sm"
                            : "text-[#F8F3E7] hover:bg-[#4B011D] hover:text-[#FFFFFF]"
                        }
                      `
                    }
                  >
                    <Icon
                      size={18}
                      strokeWidth={1.9}
                    />

                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
          </div>
        </nav>

        {/* USER SECTION */}
        <div className="border-t border-[#4B011D] p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-[#380116] p-3">
            {/* AVATAR */}
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F8F3E7] text-sm font-bold text-[#70012B]">
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                (
                  profile?.name ||
                  user?.displayName ||
                  "U"
                )
                  .charAt(0)
                  .toUpperCase()
              )}
            </div>

            {/* USER INFO */}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#FFFFFF]">
                {profile?.name ||
                  user?.displayName ||
                  "User"}
              </p>

              <p className="truncate text-[11px] text-[#D9BFC3]">
                {profile?.role || "User"}
              </p>
            </div>
          </div>

          {/* SIGN OUT */}
          <button
            type="button"
            onClick={logout}
            className="
              flex w-full items-center gap-3
              rounded-xl px-3 py-2.5
              text-sm
              text-[#F8F3E7]
              transition
              hover:bg-[#4B011D]
              hover:text-[#FFFFFF]
            "
          >
            <LogOut
              size={18}
              strokeWidth={1.9}
            />

            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* MOBILE MENU BUTTON */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="
          fixed left-4 top-4 z-30
          flex h-10 w-10 items-center justify-center
          rounded-xl
          border border-[#5D0124]
          bg-[#380116]
          text-[#F8F3E7]
          shadow-sm
          transition
          hover:bg-[#4B011D]
          hover:text-[#FFFFFF]
          md:hidden
        "
        aria-label="Open menu"
      >
        <Menu size={21} />
      </button>
    </>
  );
}

export default Sidebar;