import { useEffect, useMemo, useState } from "react";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";

import {
  Wallet,
  Receipt,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  IndianRupee,
  CalendarDays,
  CheckCircle2,
  Clock3,
  TrendingUp,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { db } from "../firebase/config";

const paymentInitialForm = {
  clientId: "",
  clientName: "",
  amount: "",
  dueDate: "",
  status: "Pending",
  paymentDate: "",
  notes: "",
};

const expenseInitialForm = {
  title: "",
  category: "Other",
  amount: "",
  date: "",
  clientId: "",
  clientName: "General Agency Expense",
  paidBy: "Agency",
  notes: "",
};

const categories = [
  "Editor",
  "Designer",
  "Software",
  "Marketing",
  "Equipment",
  "Travel",
  "Office",
  "Other",
];

function Financials() {
  const [activeTab, setActiveTab] = useState("payments");

  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [clients, setClients] = useState([]);

  const [paymentForm, setPaymentForm] = useState(
    paymentInitialForm
  );
  const [expenseForm, setExpenseForm] = useState(
    expenseInitialForm
  );

  const [editingPayment, setEditingPayment] =
    useState(null);
  const [editingExpense, setEditingExpense] =
    useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] =
    useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const unsubscribers = [];

    const subscribe = (collectionName, setter) => {
      const unsubscribe = onSnapshot(
        collection(db, collectionName),
        (snapshot) => {
          setter(
            snapshot.docs.map((item) => ({
              id: item.id,
              ...item.data(),
            }))
          );
          setLoading(false);
          setError("");
        },
        (snapshotError) => {
          console.error(
            `Error loading ${collectionName}:`,
            snapshotError
          );
          setError(
            `Unable to load ${collectionName}. Please refresh and try again.`
          );
          setLoading(false);
        }
      );

      unsubscribers.push(unsubscribe);
    };

    subscribe("payments", setPayments);
    subscribe("expenses", setExpenses);
    subscribe("clients", setClients);

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  /* --------------------------------
     COMBINED FINANCIAL SUMMARY
  -------------------------------- */

  const totalRevenue = useMemo(
    () =>
      payments
        .filter((payment) => payment.status === "Paid")
        .reduce(
          (total, payment) =>
            total + Number(payment.amount || 0),
          0
        ),
    [payments]
  );

  const pendingAmount = useMemo(
    () =>
      payments
        .filter((payment) => payment.status === "Pending")
        .reduce(
          (total, payment) =>
            total + Number(payment.amount || 0),
          0
        ),
    [payments]
  );

  const totalExpenses = useMemo(
    () =>
      expenses.reduce(
        (total, expense) =>
          total + Number(expense.amount || 0),
        0
      ),
    [expenses]
  );

  const netBalance = totalRevenue - totalExpenses;

  const currentMonthExpenses = useMemo(() => {
    const now = new Date();

    return expenses
      .filter((expense) => {
        if (!expense.date) return false;

        const date = new Date(expense.date);

        return (
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear()
        );
      })
      .reduce(
        (total, expense) =>
          total + Number(expense.amount || 0),
        0
      );
  }, [expenses]);

  const paidCount = payments.filter(
    (payment) => payment.status === "Paid"
  ).length;

  const pendingCount = payments.filter(
    (payment) => payment.status === "Pending"
  ).length;

  const editorExpenses = expenses
    .filter((expense) => expense.category === "Editor")
    .reduce(
      (total, expense) =>
        total + Number(expense.amount || 0),
      0
    );

  const designerExpenses = expenses
    .filter((expense) => expense.category === "Designer")
    .reduce(
      (total, expense) =>
        total + Number(expense.amount || 0),
      0
    );

  /* --------------------------------
     FILTERS
  -------------------------------- */

  const filteredPayments = useMemo(() => {
    const query = search.toLowerCase().trim();

    return [...payments]
      .filter((payment) => {
        const matchesSearch =
          !query ||
          payment.clientName
            ?.toLowerCase()
            .includes(query) ||
          payment.notes?.toLowerCase().includes(query);

        const matchesStatus =
          paymentFilter === "All" ||
          payment.status === paymentFilter;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const dateA =
          a.dueDate || a.paymentDate || "";
        const dateB =
          b.dueDate || b.paymentDate || "";

        return (
          new Date(dateB) - new Date(dateA)
        );
      });
  }, [payments, search, paymentFilter]);

  const filteredExpenses = useMemo(() => {
    const query = search.toLowerCase().trim();

    return [...expenses]
      .filter((expense) => {
        const matchesSearch =
          !query ||
          expense.title
            ?.toLowerCase()
            .includes(query) ||
          expense.category
            ?.toLowerCase()
            .includes(query) ||
          expense.clientName
            ?.toLowerCase()
            .includes(query) ||
          expense.notes
            ?.toLowerCase()
            .includes(query);

        const matchesCategory =
          categoryFilter === "All" ||
          expense.category === categoryFilter;

        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        const dateA = a.date || "";
        const dateB = b.date || "";

        return (
          new Date(dateB) - new Date(dateA)
        );
      });
  }, [expenses, search, categoryFilter]);

  /* --------------------------------
     HELPERS
  -------------------------------- */

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));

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

  const isOverdue = (payment) => {
    if (
      !payment.dueDate ||
      payment.status === "Paid"
    ) {
      return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(payment.dueDate);
    dueDate.setHours(0, 0, 0, 0);

    return dueDate < today;
  };

  const getPaymentStatusClass = (status) =>
    status === "Paid"
      ? "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]"
      : "border-[#5D0124] bg-[#5D0124] text-[#F8F3E7]";

  const getCategoryClass = (category) => {
    if (
      category === "Editor" ||
      category === "Designer" ||
      category === "Office" ||
      category === "Other"
    ) {
      return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";
    }

    if (category === "Marketing") {
      return "border-[#70012B] bg-[#70012B] text-[#F8F3E7]";
    }

    return "border-[#5D0124] bg-[#5D0124] text-[#F8F3E7]";
  };

  /* --------------------------------
     MODALS
  -------------------------------- */

  const openAddPaymentModal = () => {
    setEditingPayment(null);
    setEditingExpense(null);
    setPaymentForm(paymentInitialForm);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditPaymentModal = (payment) => {
    setEditingPayment(payment);
    setEditingExpense(null);
    setFormError("");

    setPaymentForm({
      clientId: payment.clientId || "",
      clientName: payment.clientName || "",
      amount: payment.amount || "",
      dueDate: payment.dueDate || "",
      status: payment.status || "Pending",
      paymentDate: payment.paymentDate || "",
      notes: payment.notes || "",
    });

    setIsModalOpen(true);
  };

  const openAddExpenseModal = () => {
    setEditingPayment(null);
    setEditingExpense(null);
    setExpenseForm({
      ...expenseInitialForm,
      date: new Date().toISOString().split("T")[0],
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditExpenseModal = (expense) => {
    setEditingPayment(null);
    setEditingExpense(expense);
    setFormError("");

    setExpenseForm({
      title: expense.title || "",
      category: expense.category || "Other",
      amount: expense.amount || "",
      date: expense.date || "",
      clientId: expense.clientId || "",
      clientName:
        expense.clientName ||
        "General Agency Expense",
      paidBy: expense.paidBy || "Agency",
      notes: expense.notes || "",
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setEditingPayment(null);
    setEditingExpense(null);
    setPaymentForm(paymentInitialForm);
    setExpenseForm(expenseInitialForm);
    setFormError("");
  };

  /* --------------------------------
     PAYMENT FORM
  -------------------------------- */

  const handlePaymentChange = (event) => {
    const { name, value } = event.target;

    setPaymentForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handlePaymentClientChange = (event) => {
    const clientId = event.target.value;

    const selectedClient = clients.find(
      (client) => client.id === clientId
    );

    setPaymentForm((previous) => ({
      ...previous,
      clientId,
      clientName: selectedClient?.name || "",
    }));
  };

  const handlePaymentSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!paymentForm.clientId) {
      setFormError("Please select a client.");
      return;
    }

    if (
      !paymentForm.amount ||
      Number(paymentForm.amount) <= 0
    ) {
      setFormError("Please enter a valid payment amount.");
      return;
    }

    try {
      setSaving(true);

      const paymentData = {
        clientId: paymentForm.clientId,
        clientName: paymentForm.clientName,
        amount: Number(paymentForm.amount),
        dueDate: paymentForm.dueDate,
        status: paymentForm.status,
        paymentDate:
          paymentForm.status === "Paid"
            ? paymentForm.paymentDate ||
              new Date().toISOString().split("T")[0]
            : "",
        notes: paymentForm.notes.trim(),
      };

      if (editingPayment) {
        await updateDoc(
          doc(db, "payments", editingPayment.id),
          {
            ...paymentData,
            updatedAt: serverTimestamp(),
          }
        );
      } else {
        await addDoc(collection(db, "payments"), {
          ...paymentData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      closeModal();
    } catch (saveError) {
      console.error(
        "Error saving payment:",
        saveError
      );
      setFormError(
        "Something went wrong while saving the payment."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePayment = async (payment) => {
    if (
      !window.confirm(
        `Are you sure you want to delete this payment for "${payment.clientName}"?`
      )
    ) {
      return;
    }

    try {
      await deleteDoc(
        doc(db, "payments", payment.id)
      );
    } catch (deleteError) {
      console.error(
        "Error deleting payment:",
        deleteError
      );
      setError("Unable to delete the payment.");
    }
  };

  /* --------------------------------
     EXPENSE FORM
  -------------------------------- */

  const handleExpenseChange = (event) => {
    const { name, value } = event.target;

    setExpenseForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleExpenseClientChange = (event) => {
    const clientId = event.target.value;

    if (!clientId) {
      setExpenseForm((previous) => ({
        ...previous,
        clientId: "",
        clientName: "General Agency Expense",
      }));
      return;
    }

    const selectedClient = clients.find(
      (client) => client.id === clientId
    );

    setExpenseForm((previous) => ({
      ...previous,
      clientId,
      clientName:
        selectedClient?.name ||
        "General Agency Expense",
    }));
  };

  const handleExpenseSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!expenseForm.title.trim()) {
      setFormError("Please enter an expense name.");
      return;
    }

    if (
      !expenseForm.amount ||
      Number(expenseForm.amount) <= 0
    ) {
      setFormError("Please enter a valid expense amount.");
      return;
    }

    if (!expenseForm.date) {
      setFormError("Please select an expense date.");
      return;
    }

    try {
      setSaving(true);

      const expenseData = {
        title: expenseForm.title.trim(),
        category: expenseForm.category,
        amount: Number(expenseForm.amount),
        date: expenseForm.date,
        clientId: expenseForm.clientId || "",
        clientName:
          expenseForm.clientName ||
          "General Agency Expense",
        paidBy: expenseForm.paidBy,
        notes: expenseForm.notes.trim(),
      };

      if (editingExpense) {
        await updateDoc(
          doc(db, "expenses", editingExpense.id),
          {
            ...expenseData,
            updatedAt: serverTimestamp(),
          }
        );
      } else {
        await addDoc(collection(db, "expenses"), {
          ...expenseData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      closeModal();
    } catch (saveError) {
      console.error(
        "Error saving expense:",
        saveError
      );
      setFormError(
        "Something went wrong while saving the expense."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (expense) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${expense.title}"?`
      )
    ) {
      return;
    }

    try {
      await deleteDoc(
        doc(db, "expenses", expense.id)
      );
    } catch (deleteError) {
      console.error(
        "Error deleting expense:",
        deleteError
      );
      setError("Unable to delete the expense.");
    }
  };

  /* --------------------------------
     STAT CARD
  -------------------------------- */

  const StatCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
    highlighted = false,
  }) => (
    <div
      className={`rounded-2xl border p-5 shadow-sm ${
        highlighted
          ? "border-[#70012B] bg-[#70012B] text-[#FFFFFF]"
          : "border-[#D9BFC3] bg-[#F8F3E7]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-sm font-medium ${
              highlighted
                ? "text-[#D9BFC3]"
                : "text-[#5D0124]"
            }`}
          >
            {title}
          </p>

          <p
            className={`mt-2 text-2xl font-bold sm:text-3xl ${
              highlighted
                ? "text-[#FFFFFF]"
                : "text-[#25000E]"
            }`}
          >
            {value}
          </p>

          <p
            className={`mt-1 text-xs ${
              highlighted
                ? "text-[#D9BFC3]"
                : "text-[#5D0124]"
            }`}
          >
            {subtitle}
          </p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D9BFC3] text-[#70012B]">
          <Icon size={19} />
        </div>
      </div>
    </div>
  );

  /* --------------------------------
     PAGE
  -------------------------------- */

  const isPaymentTab = activeTab === "payments";

  return (
    <div className="mx-auto w-full max-w-[1600px]">
      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#D9BFC3]">
            Financial Management
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Finance
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            Track client income, agency expenses and your net position.
          </p>
        </div>

        <button
          type="button"
          onClick={
            isPaymentTab
              ? openAddPaymentModal
              : openAddExpenseModal
          }
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#70012B] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#5D0124] sm:w-auto"
        >
          <Plus size={18} />
          {isPaymentTab ? "Add Payment" : "Add Expense"}
        </button>
      </div>

      {/* COMBINED SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Revenue"
          value={formatCurrency(totalRevenue)}
          subtitle={`${paidCount} paid payments`}
          icon={IndianRupee}
          highlighted
        />

        <StatCard
          title="Expenses"
          value={formatCurrency(totalExpenses)}
          subtitle={`${expenses.length} recorded expenses`}
          icon={Receipt}
        />

        <StatCard
          title="Net"
          value={formatCurrency(netBalance)}
          subtitle="Revenue minus expenses"
          icon={TrendingUp}
        />

        <StatCard
          title="Pending"
          value={formatCurrency(pendingAmount)}
          subtitle={`${pendingCount} payments awaiting`}
          icon={Clock3}
        />
      </div>

      {/* TABS */}
      <div className="mt-6 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab("payments");
              setSearch("");
            }}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              isPaymentTab
                ? "bg-[#70012B] text-[#FFFFFF]"
                : "text-[#5D0124] hover:bg-[#FFFFFF]"
            }`}
          >
            <Wallet size={16} />
            Payments
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] ${
                isPaymentTab
                  ? "bg-[#D9BFC3] text-[#25000E]"
                  : "bg-[#D9BFC3] text-[#25000E]"
              }`}
            >
              {payments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("expenses");
              setSearch("");
            }}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              !isPaymentTab
                ? "bg-[#70012B] text-[#FFFFFF]"
                : "text-[#5D0124] hover:bg-[#FFFFFF]"
            }`}
          >
            <Receipt size={16} />
            Expenses
            <span className="rounded-full bg-[#D9BFC3] px-2 py-0.5 text-[10px] text-[#25000E]">
              {expenses.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB-SPECIFIC SUMMARY */}
      {isPaymentTab ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <p className="text-xs text-[#5D0124]">Paid</p>
            <p className="mt-1 text-xl font-bold text-[#25000E]">
              {paidCount}
            </p>
          </div>

          <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <p className="text-xs text-[#5D0124]">Pending</p>
            <p className="mt-1 text-xl font-bold text-[#25000E]">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <p className="text-xs text-[#5D0124]">Collected</p>
            <p className="mt-1 text-xl font-bold text-[#25000E]">
              {formatCurrency(totalRevenue)}
            </p>
          </div>

          <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <p className="text-xs text-[#5D0124]">To Collect</p>
            <p className="mt-1 text-xl font-bold text-[#25000E]">
              {formatCurrency(pendingAmount)}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <p className="text-xs text-[#5D0124]">This Month</p>
            <p className="mt-1 text-xl font-bold text-[#25000E]">
              {formatCurrency(currentMonthExpenses)}
            </p>
          </div>

          <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <p className="text-xs text-[#5D0124]">Editor</p>
            <p className="mt-1 text-xl font-bold text-[#25000E]">
              {formatCurrency(editorExpenses)}
            </p>
          </div>

          <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <p className="text-xs text-[#5D0124]">Designer</p>
            <p className="mt-1 text-xl font-bold text-[#25000E]">
              {formatCurrency(designerExpenses)}
            </p>
          </div>

          <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
            <p className="text-xs text-[#5D0124]">Total</p>
            <p className="mt-1 text-xl font-bold text-[#25000E]">
              {formatCurrency(totalExpenses)}
            </p>
          </div>
        </div>
      )}

      {/* SEARCH / FILTER */}
      <div className="mt-6 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5D0124]"
            />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder={
                isPaymentTab
                  ? "Search by client or notes..."
                  : "Search expenses, clients or notes..."
              }
              className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] py-2.5 pl-10 pr-4 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B] focus:ring-2 focus:ring-[#70012B]/10"
            />
          </div>

          {isPaymentTab ? (
            <select
              value={paymentFilter}
              onChange={(event) =>
                setPaymentFilter(event.target.value)
              }
              className="rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-4 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
            >
              <option value="All">All Payments</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          ) : (
            <select
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value)
              }
              className="rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-4 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
            >
              <option value="All">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 text-[#25000E]">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold">
              Something went wrong
            </p>
            <p className="mt-1 text-xs text-[#5D0124]">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* CONTENT */}
      <div className="mt-6">
        {loading ? (
          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-12 text-center">
            <p className="text-sm text-[#5D0124]">
              Loading financial records...
            </p>
          </div>
        ) : isPaymentTab ? (
          filteredPayments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D9BFC3] bg-[#F8F3E7] p-12 text-center">
              <Wallet
                size={25}
                className="mx-auto text-[#70012B]"
              />
              <h3 className="mt-4 text-base font-semibold text-[#25000E]">
                No payments found
              </h3>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7]">
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[900px] text-left">
                  <thead className="border-b border-[#D9BFC3] bg-[#F8F3E7]">
                    <tr>
                      {[
                        "Client",
                        "Amount",
                        "Due Date",
                        "Status",
                        "Payment Date",
                        "Actions",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className={`px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124] ${
                            heading === "Actions"
                              ? "text-right"
                              : ""
                          }`}
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#D9BFC3]">
                    {filteredPayments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="hover:bg-[#FFFFFF]/60"
                      >
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-[#25000E]">
                            {payment.clientName}
                          </p>
                          {payment.notes && (
                            <p className="mt-1 max-w-[220px] truncate text-xs text-[#5D0124]">
                              {payment.notes}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-[#25000E]">
                          {formatCurrency(payment.amount)}
                        </td>

                        <td className="px-5 py-4">
                          <div
                            className={`flex items-center gap-2 text-xs ${
                              isOverdue(payment)
                                ? "font-semibold text-[#70012B]"
                                : "text-[#5D0124]"
                            }`}
                          >
                            <CalendarDays size={14} />
                            {isOverdue(payment)
                              ? "Overdue · "
                              : ""}
                            {formatDate(payment.dueDate)}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getPaymentStatusClass(
                              payment.status
                            )}`}
                          >
                            {payment.status}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-xs text-[#5D0124]">
                          {formatDate(payment.paymentDate)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openEditPaymentModal(payment)
                              }
                              className="rounded-lg p-1.5 text-[#70012B] hover:bg-[#D9BFC3]"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDeletePayment(payment)
                              }
                              className="rounded-lg p-1.5 text-[#70012B] hover:bg-[#D9BFC3]"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-[#D9BFC3] md:hidden">
                {filteredPayments.map((payment) => (
                  <div key={payment.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#25000E]">
                          {payment.clientName}
                        </p>
                        <p className="mt-1 text-lg font-bold text-[#25000E]">
                          {formatCurrency(payment.amount)}
                        </p>
                      </div>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${getPaymentStatusClass(
                          payment.status
                        )}`}
                      >
                        {payment.status}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[#5D0124]">
                      <div>
                        <p className="font-semibold">
                          Due
                        </p>
                        <p className="mt-1">
                          {formatDate(payment.dueDate)}
                        </p>
                      </div>

                      <div>
                        <p className="font-semibold">
                          Paid
                        </p>
                        <p className="mt-1">
                          {formatDate(payment.paymentDate)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openEditPaymentModal(payment)
                        }
                        className="rounded-lg border border-[#D9BFC3] bg-[#F8F3E7] p-2 text-[#70012B]"
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDeletePayment(payment)
                        }
                        className="rounded-lg border border-[#D9BFC3] bg-[#F8F3E7] p-2 text-[#70012B]"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : filteredExpenses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9BFC3] bg-[#F8F3E7] p-12 text-center">
            <Receipt
              size={25}
              className="mx-auto text-[#70012B]"
            />
            <h3 className="mt-4 text-base font-semibold text-[#25000E]">
              No expenses found
            </h3>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7]">
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[950px] text-left">
                <thead className="border-b border-[#D9BFC3] bg-[#F8F3E7]">
                  <tr>
                    {[
                      "Expense",
                      "Category",
                      "Amount",
                      "Date",
                      "Related Client",
                      "Paid By",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className={`px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124] ${
                          heading === "Actions"
                            ? "text-right"
                            : ""
                        }`}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#D9BFC3]">
                  {filteredExpenses.map((expense) => (
                    <tr
                      key={expense.id}
                      className="hover:bg-[#FFFFFF]/60"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-[#25000E]">
                          {expense.title}
                        </p>
                        {expense.notes && (
                          <p className="mt-1 max-w-[220px] truncate text-xs text-[#5D0124]">
                            {expense.notes}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getCategoryClass(
                            expense.category
                          )}`}
                        >
                          {expense.category || "Other"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-[#25000E]">
                        {formatCurrency(expense.amount)}
                      </td>

                      <td className="px-5 py-4 text-xs text-[#5D0124]">
                        {formatDate(expense.date)}
                      </td>

                      <td className="px-5 py-4 text-xs text-[#5D0124]">
                        {expense.clientName ||
                          "General Agency Expense"}
                      </td>

                      <td className="px-5 py-4 text-xs text-[#5D0124]">
                        {expense.paidBy || "Agency"}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openEditExpenseModal(expense)
                            }
                            className="rounded-lg p-1.5 text-[#70012B] hover:bg-[#D9BFC3]"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteExpense(expense)
                            }
                            className="rounded-lg p-1.5 text-[#70012B] hover:bg-[#D9BFC3]"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#D9BFC3] md:hidden">
              {filteredExpenses.map((expense) => (
                <div key={expense.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#25000E]">
                        {expense.title}
                      </p>
                      <p className="mt-1 text-lg font-bold text-[#25000E]">
                        {formatCurrency(expense.amount)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${getCategoryClass(
                        expense.category
                      )}`}
                    >
                      {expense.category || "Other"}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[#5D0124]">
                    <div>
                      <p className="font-semibold">Date</p>
                      <p className="mt-1">
                        {formatDate(expense.date)}
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold">Paid By</p>
                      <p className="mt-1">
                        {expense.paidBy || "Agency"}
                      </p>
                    </div>

                    <div className="col-span-2">
                      <p className="font-semibold">
                        Related Client
                      </p>
                      <p className="mt-1">
                        {expense.clientName ||
                          "General Agency Expense"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openEditExpenseModal(expense)
                      }
                      className="rounded-lg border border-[#D9BFC3] bg-[#F8F3E7] p-2 text-[#70012B]"
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDeleteExpense(expense)
                      }
                      className="rounded-lg border border-[#D9BFC3] bg-[#F8F3E7] p-2 text-[#70012B]"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MODAL */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#130007]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-[#F8F3E7] shadow-2xl sm:max-w-lg sm:rounded-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#D9BFC3] bg-[#F8F3E7] px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-[#25000E]">
                  {editingPayment
                    ? "Edit Payment"
                    : editingExpense
                    ? "Edit Expense"
                    : isPaymentTab
                    ? "Add Payment"
                    : "Add Expense"}
                </h2>

                <p className="mt-0.5 text-xs text-[#5D0124]">
                  {editingPayment || editingExpense
                    ? "Update financial record details."
                    : "Add a new financial record."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-[#5D0124] hover:bg-[#D9BFC3]"
              >
                <X size={19} />
              </button>
            </div>

            {formError && (
              <div className="mx-5 mt-5 flex items-start gap-2 rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] p-3 text-xs text-[#70012B]">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {editingPayment || (!editingExpense && isPaymentTab) ? (
              <form
                onSubmit={handlePaymentSubmit}
                className="space-y-4 p-5"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Client *
                  </label>

                  <select
                    value={paymentForm.clientId}
                    onChange={handlePaymentClientChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  >
                    <option value="">Select client</option>
                    {clients.map((client) => (
                      <option
                        key={client.id}
                        value={client.id}
                      >
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                      Amount *
                    </label>
                    <div className="relative">
                      <IndianRupee
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5D0124]"
                      />
                      <input
                        type="number"
                        min="0"
                        name="amount"
                        value={paymentForm.amount}
                        onChange={handlePaymentChange}
                        placeholder="0"
                        required
                        className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] py-2.5 pl-9 pr-3.5 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                      Status
                    </label>
                    <select
                      name="status"
                      value={paymentForm.status}
                      onChange={handlePaymentChange}
                      className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                      Due Date
                    </label>
                    <input
                      type="date"
                      name="dueDate"
                      value={paymentForm.dueDate}
                      onChange={handlePaymentChange}
                      className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                      Payment Date
                    </label>
                    <input
                      type="date"
                      name="paymentDate"
                      value={paymentForm.paymentDate}
                      onChange={handlePaymentChange}
                      disabled={
                        paymentForm.status !== "Paid"
                      }
                      className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none disabled:opacity-50 focus:border-[#70012B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Notes
                  </label>
                  <textarea
                    name="notes"
                    value={paymentForm.notes}
                    onChange={handlePaymentChange}
                    placeholder="Add payment notes..."
                    rows={4}
                    className="w-full resize-none rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B]"
                  />
                </div>

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#5D0124] hover:bg-[#D9BFC3]"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#70012B] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#5D0124] disabled:opacity-60"
                  >
                    {saving
                      ? "Saving..."
                      : editingPayment
                      ? "Save Changes"
                      : "Add Payment"}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={handleExpenseSubmit}
                className="space-y-4 p-5"
              >
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Expense *
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={expenseForm.title}
                    onChange={handleExpenseChange}
                    placeholder="e.g. Editor salary"
                    required
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                      Category
                    </label>
                    <select
                      name="category"
                      value={expenseForm.category}
                      onChange={handleExpenseChange}
                      className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                    >
                      {categories.map((category) => (
                        <option
                          key={category}
                          value={category}
                        >
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                      Amount *
                    </label>
                    <div className="relative">
                      <IndianRupee
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5D0124]"
                      />
                      <input
                        type="number"
                        min="0"
                        name="amount"
                        value={expenseForm.amount}
                        onChange={handleExpenseChange}
                        placeholder="0"
                        required
                        className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] py-2.5 pl-9 pr-3.5 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B]"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                      Date *
                    </label>
                    <input
                      type="date"
                      name="date"
                      value={expenseForm.date}
                      onChange={handleExpenseChange}
                      required
                      className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                      Paid By
                    </label>
                    <input
                      type="text"
                      name="paidBy"
                      value={expenseForm.paidBy}
                      onChange={handleExpenseChange}
                      placeholder="Agency"
                      className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Related Client
                  </label>
                  <select
                    value={expenseForm.clientId}
                    onChange={handleExpenseClientChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  >
                    <option value="">
                      General Agency Expense
                    </option>
                    {clients.map((client) => (
                      <option
                        key={client.id}
                        value={client.id}
                      >
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Notes
                  </label>
                  <textarea
                    name="notes"
                    value={expenseForm.notes}
                    onChange={handleExpenseChange}
                    placeholder="Add expense notes..."
                    rows={4}
                    className="w-full resize-none rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B]"
                  />
                </div>

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#5D0124] hover:bg-[#D9BFC3]"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#70012B] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#5D0124] disabled:opacity-60"
                  >
                    {saving
                      ? "Saving..."
                      : editingExpense
                      ? "Save Changes"
                      : "Add Expense"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Financials;
