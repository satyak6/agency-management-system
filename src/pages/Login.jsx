import { useAuth } from "../context/AuthContext";

function Login() {
  const { loginWithGoogle } = useAuth();

  const handleLogin = async () => {
    try {
      await loginWithGoogle();
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#25000E] px-4">
      <div className="w-full max-w-md">

        {/* Logo / Brand */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8F3E7] shadow-lg">
            <span className="text-xl font-bold text-[#70012B]">
              A
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#FFFFFF] sm:text-4xl">
            Agency Management
          </h1>

          <p className="mt-2 text-sm text-[#D9BFC3] sm:text-base">
            Manage your agency, clients and workflow in one place.
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-[#5D0124] bg-[#380116] p-6 shadow-2xl sm:p-8">

          <div className="mb-6">
            <h2 className="text-lg font-semibold text-[#FFFFFF]">
              Welcome back
            </h2>

            <p className="mt-1 text-sm text-[#D9BFC3]">
              Sign in to access your agency dashboard.
            </p>
          </div>

          {/* Google Login */}
          <button
            onClick={handleLogin}
            className="
              flex w-full items-center justify-center gap-3
              rounded-xl
              border border-[#5D0124]
              bg-[#F8F3E7]
              px-4 py-3
              text-sm font-semibold
              text-[#25000E]
              transition
              hover:bg-white
              active:scale-[0.99]
            "
          >
            {/* Google Icon */}
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M21.35 12.23c0-.79-.07-1.55-.22-2.27H12v4.3h5.23a4.47 4.47 0 0 1-1.94 2.93v2.43h3.14c1.84-1.7 2.92-4.2 2.92-7.39Z"
              />
              <path
                fill="#34A853"
                d="M12 21.5c2.63 0 4.84-.87 6.45-2.35l-3.14-2.43c-.87.58-1.98.92-3.31.92-2.54 0-4.7-1.72-5.47-4.03H3.29v2.5A9.74 9.74 0 0 0 12 21.5Z"
              />
              <path
                fill="#FBBC05"
                d="M6.53 13.61a5.85 5.85 0 0 1 0-3.72v-2.5H3.29a9.5 9.5 0 0 0 0 8.72l3.24-2.5Z"
              />
              <path
                fill="#EA4335"
                d="M12 5.86c1.43 0 2.71.49 3.72 1.45l2.79-2.79C16.84 2.96 14.63 2.1 12 2.1a9.74 9.74 0 0 0-8.71 5.29l3.24 2.5C7.3 7.58 9.46 5.86 12 5.86Z"
              />
            </svg>

            Continue with Google
          </button>

          <p className="mt-6 text-center text-xs leading-relaxed text-[#D9BFC3]">
            Only authorized agency accounts can access the dashboard.
          </p>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-[#9A8186]">
          Agency Management System
        </p>

      </div>
    </div>
  );
}

export default Login;