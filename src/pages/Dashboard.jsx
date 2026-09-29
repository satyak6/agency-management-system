import { useEffect, useMemo, useState } from "react";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  limit,
} from "firebase/firestore";

import {
  Users,
  UserPlus,
  Video,
  CheckSquare,
  Wallet,
  Receipt,
  TrendingUp,
  Clock3,
  CalendarDays,
  ArrowUpRight,
  CircleDollarSign,
  UserCog,
} from "lucide-react";

import { db } from "../firebase/config";

function Dashboard() {
  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [content, setContent] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [team, setTeam] = useState([]);

  useEffect(() => {
    const unsubscribers = [];

    const collections = [
      ["clients", setClients],
      ["leads", setLeads],
      ["content", setContent],
      ["tasks", setTasks],
      ["payments", setPayments],
      ["expenses", setExpenses],
      ["team", setTeam],
    ];

    collections.forEach(([collectionName, setter]) => {
      const unsubscribe = onSnapshot(
        collection(db, collectionName),
        (snapshot) => {
          setter(
            snapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }))
          );
        },
        (error) => {
          console.error(
            `Error loading ${collectionName}:`,
            error
          );
        }
      );

      unsubscribers.push(unsubscribe);
    });

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  /* -----------------------------
     BASIC COUNTS
  ----------------------------- */

  const activeClients = useMemo(
    () =>
      clients.filter(
        (client) =>
          client.status !== "Inactive" &&
          client.status !== "inactive"
      ),
    [clients]
  );

  const activeLeads = useMemo(
    () =>
      leads.filter(
        (lead) =>
          lead.status !== "Converted" &&
          lead.status !== "Lost"
      ),
    [leads]
  );

  const activeContent = useMemo(
    () =>
      content.filter(
        (item) => item.status !== "Published"
      ),
    [content]
  );

  const activeTasks = useMemo(
    () =>
      tasks.filter(
        (task) => task.status !== "Completed"
      ),
    [tasks]
  );

  /* -----------------------------
     FINANCIALS
  ----------------------------- */

  const revenue = useMemo(() => {
    return payments
      .filter((payment) => payment.status === "Paid")
      .reduce(
        (total, payment) =>
          total + Number(payment.amount || 0),
        0
      );
  }, [payments]);

  const pendingPayments = useMemo(() => {
    return payments
      .filter((payment) => payment.status === "Pending")
      .reduce(
        (total, payment) =>
          total + Number(payment.amount || 0),
        0
      );
  }, [payments]);

  const totalExpenses = useMemo(() => {
    return expenses.reduce(
      (total, expense) =>
        total + Number(expense.amount || 0),
      0
    );
  }, [expenses]);

  const profit = revenue - totalExpenses;

  /* -----------------------------
     CONTENT
  ----------------------------- */

  const contentInProduction = useMemo(() => {
    return content.filter(
      (item) =>
        item.status !== "Published" &&
        item.status !== "Idea"
    ).length;
  }, [content]);

  const publishedContent = useMemo(() => {
    return content.filter(
      (item) => item.status === "Published"
    ).length;
  }, [content]);

  /* -----------------------------
     TASKS
  ----------------------------- */

  const completedTasks = useMemo(() => {
    return tasks.filter(
      (task) => task.status === "Completed"
    ).length;
  }, [tasks]);

  /* -----------------------------
     LEADS
  ----------------------------- */

  const convertedLeads = useMemo(() => {
    return leads.filter(
      (lead) => lead.status === "Converted"
    ).length;
  }, [leads]);

  /* -----------------------------
     TEAM
  ----------------------------- */

  const activeTeamMembers = useMemo(() => {
    return team.filter(
      (member) =>
        member.status === "Active" ||
        !member.status
    ).length;
  }, [team]);

  /* -----------------------------
     UPCOMING TASKS
  ----------------------------- */

  const upcomingTasks = useMemo(() => {
    return [...tasks]
      .filter(
        (task) =>
          task.status !== "Completed" &&
          task.dueDate
      )
      .sort((a, b) => {
        return (
          new Date(a.dueDate) -
          new Date(b.dueDate)
        );
      })
      .slice(0, 5);
  }, [tasks]);

  /* -----------------------------
     RECENT PAYMENTS
  ----------------------------- */

  const recentPayments = useMemo(() => {
    return [...payments]
      .sort((a, b) => {
        const dateA =
          a.paymentDate || a.dueDate || "";
        const dateB =
          b.paymentDate || b.dueDate || "";

        return (
          new Date(dateB) -
          new Date(dateA)
        );
      })
      .slice(0, 5);
  }, [payments]);

  /* -----------------------------
     HELPERS
  ----------------------------- */

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getPriorityClass = (priority) => {
    switch (priority) {
      case "High":
        return "bg-[#70012B] text-[#F8F3E7] border-[#70012B]";

      case "Medium":
        return "bg-[#5D0124] text-[#F8F3E7] border-[#5D0124]";

      case "Low":
        return "bg-[#4B011D] text-[#F8F3E7] border-[#4B011D]";

      default:
        return "bg-[#25000E] text-[#5D0124] border-[#5D0124]";
    }
  };

  const getPaymentClass = (status) => {
    if (status === "Paid") {
      return "bg-[#4B011D] text-[#F8F3E7] border-[#4B011D]";
    }

    return "bg-[#5D0124] text-[#F8F3E7] border-[#5D0124]";
  };

  /* -----------------------------
     STAT CARD
  ----------------------------- */

  const StatCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
  }) => {
    return (
      <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#5D0124]">
              {title}
            </p>

            <p className="mt-2 truncate text-2xl font-bold text-[#25000E] sm:text-3xl">
              {value}
            </p>

            {subtitle && (
              <p className="mt-1 text-xs text-[#5D0124]">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#70012B] text-[#F8F3E7]">
            <Icon size={19} />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1600px]">

      {/* HEADER */}
      <div className="mb-6">
        <p className="text-sm font-medium text-[#D9BFC3]">
          Overview
        </p>

        <div className="mt-1 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
              Dashboard
            </h1>

            <p className="mt-1 text-sm text-[#D9BFC3]">
              Here's what's happening with your agency.
            </p>
          </div>
        </div>
      </div>

      {/* TOP STATS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Clients"
          value={activeClients.length}
          subtitle={`${clients.length} total clients`}
          icon={Users}
        />

        <StatCard
          title="Active Leads"
          value={activeLeads.length}
          subtitle={`${convertedLeads} converted`}
          icon={UserPlus}
        />

        <StatCard
          title="Active Content"
          value={activeContent.length}
          subtitle={`${publishedContent} published`}
          icon={Video}
        />

        <StatCard
          title="Active Tasks"
          value={activeTasks.length}
          subtitle={`${completedTasks} completed`}
          icon={CheckSquare}
        />
      </div>

      {/* FINANCIAL OVERVIEW */}
      <section className="mt-6">
        <div className="mb-4 flex items-center gap-2">
          <CircleDollarSign
            size={19}
            className="text-[#70012B]"
          />

          <h2 className="text-lg font-semibold text-[#FFFFFF]">
            Financial Overview
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 text-[#25000E] shadow-sm">
            <p className="text-sm text-[#5D0124]">
              Revenue
            </p>

            <p className="mt-2 text-2xl font-bold sm:text-3xl">
              {formatCurrency(revenue)}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Paid payments
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
            <p className="text-sm text-[#5D0124]">
              Pending
            </p>

            <p className="mt-2 text-2xl font-bold text-[#25000E] sm:text-3xl">
              {formatCurrency(pendingPayments)}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Awaiting payment
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
            <p className="text-sm text-[#5D0124]">
              Expenses
            </p>

            <p className="mt-2 text-2xl font-bold text-[#25000E] sm:text-3xl">
              {formatCurrency(totalExpenses)}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Total recorded expenses
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
            <p className="text-sm text-[#5D0124]">
              Profit
            </p>

            <p
              className={`mt-2 text-2xl font-bold sm:text-3xl ${
                profit >= 0
                  ? "text-[#25000E]"
                  : "text-[#70012B]"
              }`}
            >
              {formatCurrency(profit)}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Revenue minus expenses
            </p>
          </div>

        </div>
      </section>

      {/* CONTENT + TASK OVERVIEW */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* CONTENT */}
        <section className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Video
                size={19}
                className="text-[#70012B]"
              />

              <h2 className="text-lg font-semibold text-[#25000E]">
                Content Overview
              </h2>
            </div>

            <span className="rounded-full bg-[#D9BFC3] px-3 py-1 text-xs font-medium text-[#70012B]">
              {content.length} total
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
              <p className="text-xs text-[#5D0124]">
                In Production
              </p>

              <p className="mt-1 text-2xl font-bold text-[#25000E]">
                {contentInProduction}
              </p>
            </div>

            <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
              <p className="text-xs text-[#5D0124]">
                Published
              </p>

              <p className="mt-1 text-2xl font-bold text-[#25000E]">
                {publishedContent}
              </p>
            </div>
          </div>
        </section>

        {/* TASKS */}
        <section className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckSquare
                size={19}
                className="text-[#70012B]"
              />

              <h2 className="text-lg font-semibold text-[#25000E]">
                Task Overview
              </h2>
            </div>

            <span className="rounded-full bg-[#D9BFC3] px-3 py-1 text-xs font-medium text-[#70012B]">
              {tasks.length} total
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
              <p className="text-xs text-[#5D0124]">
                Active
              </p>

              <p className="mt-1 text-2xl font-bold text-[#25000E]">
                {activeTasks.length}
              </p>
            </div>

            <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
              <p className="text-xs text-[#5D0124]">
                Completed
              </p>

              <p className="mt-1 text-2xl font-bold text-[#25000E]">
                {completedTasks}
              </p>
            </div>
          </div>
        </section>

      </div>

      {/* UPCOMING TASKS + RECENT PAYMENTS */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* UPCOMING TASKS */}
        <section className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] shadow-sm">

          <div className="border-b border-[#D9BFC3] p-5">
            <div className="flex items-center gap-2">
              <CalendarDays
                size={19}
                className="text-[#70012B]"
              />

              <h2 className="text-lg font-semibold text-[#25000E]">
                Upcoming Tasks
              </h2>
            </div>
          </div>

          {upcomingTasks.length === 0 ? (
            <div className="p-8 text-center">
              <Clock3
                size={28}
                className="mx-auto text-[#5D0124]"
              />

              <p className="mt-3 text-sm font-medium text-[#25000E]">
                No upcoming tasks
              </p>

              <p className="mt-1 text-xs text-[#5D0124]">
                Your upcoming tasks will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#D9BFC3]">
              {upcomingTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#25000E]">
                      {task.title || "Untitled task"}
                    </p>

                    <p className="mt-1 truncate text-xs text-[#5D0124]">
                      {task.clientName || "No client assigned"}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {task.priority && (
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${getPriorityClass(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                    )}

                    <span className="text-xs text-[#5D0124]">
                      {formatDate(task.dueDate)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* RECENT PAYMENTS */}
        <section className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] shadow-sm">

          <div className="border-b border-[#D9BFC3] p-5">
            <div className="flex items-center gap-2">
              <Wallet
                size={19}
                className="text-[#70012B]"
              />

              <h2 className="text-lg font-semibold text-[#25000E]">
                Recent Payments
              </h2>
            </div>
          </div>

          {recentPayments.length === 0 ? (
            <div className="p-8 text-center">
              <Wallet
                size={28}
                className="mx-auto text-[#5D0124]"
              />

              <p className="mt-3 text-sm font-medium text-[#25000E]">
                No payments yet
              </p>

              <p className="mt-1 text-xs text-[#5D0124]">
                Recent payments will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#D9BFC3]">
              {recentPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between gap-4 p-5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#25000E]">
                      {payment.clientName || "Unknown client"}
                    </p>

                    <p className="mt-1 text-xs text-[#5D0124]">
                      {formatDate(
                        payment.paymentDate ||
                          payment.dueDate
                      )}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-[#25000E]">
                      {formatCurrency(payment.amount)}
                    </p>

                    <span
                      className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getPaymentClass(
                        payment.status
                      )}`}
                    >
                      {payment.status || "Pending"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>

      {/* AGENCY SUMMARY */}
      <section className="mt-6 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">

        <div className="flex items-center gap-2">
          <TrendingUp
            size={19}
            className="text-[#70012B]"
          />

          <h2 className="text-lg font-semibold text-[#25000E]">
            Agency Summary
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

          <div className="flex items-center gap-3 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#70012B] text-[#F8F3E7]">
              <UserCog size={18} />
            </div>

            <div>
              <p className="text-xs text-[#5D0124]">
                Active Team
              </p>

              <p className="text-lg font-bold text-[#25000E]">
                {activeTeamMembers}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#70012B] text-[#F8F3E7]">
              <Wallet size={18} />
            </div>

            <div>
              <p className="text-xs text-[#5D0124]">
                Pending Payments
              </p>

              <p className="text-lg font-bold text-[#25000E]">
                {formatCurrency(pendingPayments)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#70012B] text-[#F8F3E7]">
              <ArrowUpRight size={18} />
            </div>

            <div>
              <p className="text-xs text-[#5D0124]">
                Converted Leads
              </p>

              <p className="text-lg font-bold text-[#25000E]">
                {convertedLeads}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#70012B] text-[#F8F3E7]">
              <Receipt size={18} />
            </div>

            <div>
              <p className="text-xs text-[#5D0124]">
                Total Expenses
              </p>

              <p className="text-lg font-bold text-[#25000E]">
                {formatCurrency(totalExpenses)}
              </p>
            </div>
          </div>

        </div>
      </section>

    </div>
  );
}

export default Dashboard;