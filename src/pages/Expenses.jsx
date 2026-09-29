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
    Receipt,
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    IndianRupee,
    CalendarDays,
    FileText,
    Tag,
    Users,
    AlertCircle,
    RefreshCw,
  } from "lucide-react";

import { db } from "../firebase/config";

const initialForm = {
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

function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [clients, setClients] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingExpense, setEditingExpense] =
    useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  /* --------------------------------
     LOAD EXPENSES
  -------------------------------- */

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "expenses"),
      (snapshot) => {
        const data = snapshot.docs.map((expense) => ({
          id: expense.id,
          ...expense.data(),
        }));

        setExpenses(data);
        setError("");
        setLoading(false);
      },
      (error) => {
        console.error("Error loading expenses:", error);
        setError("Unable to load expenses. Please refresh and try again.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  /* --------------------------------
     LOAD CLIENTS
  -------------------------------- */

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "clients"),
      (snapshot) => {
        const data = snapshot.docs.map((client) => ({
          id: client.id,
          ...client.data(),
        }));

        setClients(data);
      },
      (error) => {
        console.error("Error loading clients:", error);
        setError("Unable to load clients. Please refresh and try again.");
      }
    );

    return () => unsubscribe();
  }, []);

  /* --------------------------------
     SUMMARY
  -------------------------------- */

  const totalExpenses = useMemo(() => {
    return expenses.reduce(
      (total, expense) =>
        total + Number(expense.amount || 0),
      0
    );
  }, [expenses]);

  const currentMonthExpenses = useMemo(() => {
    const now = new Date();

    return expenses
      .filter((expense) => {
        if (!expense.date) return false;

        const expenseDate = new Date(expense.date);

        return (
          expenseDate.getMonth() === now.getMonth() &&
          expenseDate.getFullYear() === now.getFullYear()
        );
      })
      .reduce(
        (total, expense) =>
          total + Number(expense.amount || 0),
        0
      );
  }, [expenses]);

  const editorExpenses = useMemo(() => {
    return expenses
      .filter(
        (expense) =>
          expense.category === "Editor"
      )
      .reduce(
        (total, expense) =>
          total + Number(expense.amount || 0),
        0
      );
  }, [expenses]);

  const designerExpenses = useMemo(() => {
    return expenses
      .filter(
        (expense) =>
          expense.category === "Designer"
      )
      .reduce(
        (total, expense) =>
          total + Number(expense.amount || 0),
        0
      );
  }, [expenses]);

  /* --------------------------------
     FILTER
  -------------------------------- */

  const filteredExpenses = useMemo(() => {
    const query = search.toLowerCase().trim();

    return expenses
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

  const getCategoryClass = (category) => {
    switch (category) {
      case "Editor":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";

      case "Designer":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";

      case "Software":
        return "border-[#5D0124] bg-[#5D0124] text-[#F8F3E7]";

      case "Marketing":
        return "border-[#70012B] bg-[#70012B] text-[#F8F3E7]";

      case "Equipment":
        return "border-[#5D0124] bg-[#5D0124] text-[#F8F3E7]";

      case "Travel":
        return "border-[#4B011D] bg-[#4B011D] text-[#F8F3E7]";

      case "Office":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";

      default:
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";
    }
  };

  /* --------------------------------
     MODAL
  -------------------------------- */

  const openAddModal = () => {
    setFormError("");
    setEditingExpense(null);

    setForm({
      ...initialForm,
      date: new Date()
        .toISOString()
        .split("T")[0],
    });

    setIsModalOpen(true);
  };

  const openEditModal = (expense) => {
    setFormError("");
    setEditingExpense(expense);

    setForm({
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
    setFormError("");
    setEditingExpense(null);
    setForm(initialForm);
  };

  /* --------------------------------
     FORM
  -------------------------------- */

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleClientChange = (event) => {
    const clientId = event.target.value;

    if (!clientId) {
      setForm((previous) => ({
        ...previous,
        clientId: "",
        clientName: "General Agency Expense",
      }));

      return;
    }

    const selectedClient = clients.find(
      (client) => client.id === clientId
    );

    setForm((previous) => ({
      ...previous,
      clientId,
      clientName:
        selectedClient?.name ||
        "General Agency Expense",
    }));
  };

  /* --------------------------------
     ADD / EDIT
  -------------------------------- */

  const handleSubmit = async (event) => {
    event.preventDefault();

    setFormError("");

    if (!form.title.trim()) {
      setFormError("Please enter an expense title.");
      return;
    }

    if (!form.amount || Number(form.amount) <= 0) {
      setFormError("Please enter a valid expense amount.");
      return;
    }

    if (!form.date) {
      setFormError("Please select an expense date.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const expenseData = {
        title: form.title.trim(),
        category: form.category,
        amount: Number(form.amount),
        date: form.date,
        clientId: form.clientId || "",
        clientName:
          form.clientName ||
          "General Agency Expense",
        paidBy: form.paidBy,
        notes: form.notes.trim(),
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
    } catch (error) {
      console.error(
        "Error saving expense:",
        error
      );

      setFormError("Something went wrong while saving the expense. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  /* --------------------------------
     DELETE
  -------------------------------- */

  const handleDelete = async (expense) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${expense.title}"?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(
        doc(db, "expenses", expense.id)
      );
    } catch (error) {
      console.error(
        "Error deleting expense:",
        error
      );

      setError("Something went wrong while deleting the expense. Please try again.");
    }
  };

  const refreshPage = () => {
    window.location.reload();
  };

  /* --------------------------------
     STAT CARD
  -------------------------------- */

  const StatCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
  }) => (
    <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 text-[#25000E] shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#5D0124]">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-[#25000E] sm:text-3xl">
            {value}
          </p>

          <p className="mt-1 text-xs text-[#5D0124]">
            {subtitle}
          </p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D9BFC3] text-[#70012B]">
          <Icon size={19} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-[1600px]">

      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#D9BFC3]">
            Financial Management
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Expenses
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            Track agency expenses, team payments and operating costs.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="
            flex w-full items-center justify-center gap-2
            rounded-xl bg-[#70012B]
            px-4 py-2.5
            text-sm font-medium text-[#F8F3E7]
            shadow-sm transition
            hover:bg-[#5D0124]
            active:scale-[0.99]
            sm:w-auto
          "
        >
          <Plus size={18} />
          Add Expense
        </button>
      </div>

      {error && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 text-[#25000E] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Something went wrong</p>
              <p className="mt-0.5 text-xs">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={refreshPage}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] px-3 py-2 text-xs font-medium text-[#70012B] hover:bg-[#D9BFC3]"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      )}

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Expenses"
          value={formatCurrency(totalExpenses)}
          subtitle="All recorded expenses"
          icon={Receipt}
        />

        <StatCard
          title="This Month"
          value={formatCurrency(currentMonthExpenses)}
          subtitle="Current month spending"
          icon={CalendarDays}
        />

        <StatCard
          title="Editor Costs"
          value={formatCurrency(editorExpenses)}
          subtitle="Editor-related expenses"
          icon={Tag}
        />

        <StatCard
          title="Designer Costs"
          value={formatCurrency(designerExpenses)}
          subtitle="Designer-related expenses"
          icon={Tag}
        />
      </div>

      {/* SEARCH + FILTER */}
      <div className="mt-6 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
            />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search expenses..."
              className="
                w-full rounded-xl
                border border-[#D9BFC3]
                bg-[#F8F3E7]
                py-2.5 pl-10 pr-4
                text-sm text-[#25000E]
                outline-none
                placeholder:text-[#D9BFC3]
                focus:border-[#70012B]
                focus:ring-2
                focus:ring-[#70012B]/10
              "
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value)
            }
            className="
              rounded-xl
              border border-[#D9BFC3]
              bg-[#F8F3E7]
              px-4 py-2.5
              text-sm text-[#25000E]
              outline-none
              focus:border-[#70012B]
              focus:ring-2
              focus:ring-[#70012B]/10
            "
          >
            <option value="All">
              All Categories
            </option>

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
      </div>

      {/* EXPENSE LIST */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            <div className="hidden overflow-hidden rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] shadow-sm md:block">
              <div className="animate-pulse">
                <div className="h-12 border-b border-[#D9BFC3] bg-[#F8F3E7]" />
                <div className="space-y-0">
                  {[1, 2, 3, 4].map((row) => (
                    <div
                      key={row}
                      className="grid grid-cols-7 gap-4 border-b border-[#D9BFC3] p-5 last:border-0"
                    >
                      <div className="h-4 rounded bg-[#D9BFC3]" />
                      <div className="h-4 rounded bg-[#D9BFC3]" />
                      <div className="h-4 rounded bg-[#D9BFC3]" />
                      <div className="h-4 rounded bg-[#D9BFC3]" />
                      <div className="h-4 rounded bg-[#D9BFC3]" />
                      <div className="h-4 rounded bg-[#D9BFC3]" />
                      <div className="ml-auto h-4 w-16 rounded bg-[#D9BFC3]" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-3 md:hidden">
              {[1, 2, 3].map((card) => (
                <div
                  key={card}
                  className="animate-pulse rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4"
                >
                  <div className="h-4 w-2/3 rounded bg-[#D9BFC3]" />
                  <div className="mt-3 h-6 w-1/3 rounded bg-[#D9BFC3]" />
                  <div className="mt-5 space-y-2">
                    <div className="h-3 rounded bg-[#D9BFC3]" />
                    <div className="h-3 rounded bg-[#D9BFC3]" />
                    <div className="h-3 w-4/5 rounded bg-[#D9BFC3]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#D9BFC3] text-[#70012B]">
              <Receipt size={22} />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-[#25000E]">
              {expenses.length === 0
                ? "No expenses yet"
                : "No matching expenses"}
            </h3>

            <p className="mt-1 text-xs text-[#5D0124]">
              {expenses.length === 0
                ? "Add your first agency expense to get started."
                : "Try changing your search or category filter."}
            </p>

            {expenses.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#70012B] px-4 py-2.5 text-sm font-medium text-[#F8F3E7] hover:bg-[#5D0124]"
              >
                <Plus size={17} />
                Add Expense
              </button>
            )}
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden overflow-hidden rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] shadow-sm md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left">
                  <thead className="border-b border-[#D9BFC3] bg-[#F8F3E7]">
                    <tr>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Expense
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Category
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Amount
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Date
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Related Client
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Paid By
                      </th>

                      <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#D9BFC3]">
                    {filteredExpenses.map(
                      (expense) => (
                        <tr
                          key={expense.id}
                          className="transition hover:bg-[#F8F3E7]/60"
                        >
                          {/* EXPENSE */}
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-[#25000E]">
                              {expense.title}
                            </p>

                            {expense.notes && (
                              <p className="mt-1 max-w-[220px] truncate text-xs text-[#D9BFC3]">
                                {expense.notes}
                              </p>
                            )}
                          </td>

                          {/* CATEGORY */}
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getCategoryClass(
                                expense.category
                              )}`}
                            >
                              {expense.category ||
                                "Other"}
                            </span>
                          </td>

                          {/* AMOUNT */}
                          <td className="px-5 py-4">
                            <span className="text-sm font-bold text-[#25000E]">
                              {formatCurrency(
                                expense.amount
                              )}
                            </span>
                          </td>

                          {/* DATE */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                              <CalendarDays
                                size={14}
                              />

                              {formatDate(
                                expense.date
                              )}
                            </div>
                          </td>

                          {/* CLIENT */}
                          <td className="px-5 py-4">
                            <span className="text-xs text-[#5D0124]">
                              {expense.clientName ||
                                "General Agency Expense"}
                            </span>
                          </td>

                          {/* PAID BY */}
                          <td className="px-5 py-4">
                            <span className="text-xs font-medium text-[#70012B]">
                              {expense.paidBy ||
                                "Agency"}
                            </span>
                          </td>

                          {/* ACTIONS */}
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  openEditModal(
                                    expense
                                  )
                                }
                                className="rounded-lg p-2 text-[#70012B] hover:bg-[#D9BFC3]"
                                aria-label="Edit expense"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleDelete(
                                    expense
                                  )
                                }
                                className="rounded-lg p-2 text-[#70012B] hover:bg-[#D9BFC3]"
                                aria-label="Delete expense"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* MOBILE CARDS */}
            <div className="space-y-3 md:hidden">
              {filteredExpenses.map((expense) => (
                <div
                  key={expense.id}
                  className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#25000E]">
                        {expense.title}
                      </p>

                      <p className="mt-1 text-lg font-bold text-[#70012B]">
                        {formatCurrency(
                          expense.amount
                        )}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-medium ${getCategoryClass(
                        expense.category
                      )}`}
                    >
                      {expense.category ||
                        "Other"}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#D9BFC3] pt-3">
                    <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                      <CalendarDays size={14} />

                      <span>
                        {formatDate(expense.date)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                      <Users size={14} />

                      <span>
                        {expense.clientName ||
                          "General Agency Expense"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                      <IndianRupee size={14} />

                      <span>
                        Paid by{" "}
                        {expense.paidBy ||
                          "Agency"}
                      </span>
                    </div>

                    {expense.notes && (
                      <div className="flex items-start gap-2 text-xs text-[#5D0124]">
                        <FileText
                          size={14}
                          className="mt-0.5 shrink-0"
                        />

                        <span>
                          {expense.notes}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openEditModal(expense)
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] px-3 py-2.5 text-xs font-medium text-[#70012B] hover:bg-[#F8F3E7]"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(expense)
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] px-3 py-2.5 text-xs font-medium text-[#70012B] hover:bg-[#D9BFC3]"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* MODAL */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#130007]/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-[#F8F3E7] shadow-2xl sm:max-w-lg sm:rounded-2xl">

            {/* HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#D9BFC3] bg-[#F8F3E7] px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-[#25000E]">
                  {editingExpense
                    ? "Edit Expense"
                    : "Add Expense"}
                </h2>

                <p className="mt-0.5 text-xs text-[#5D0124]">
                  {editingExpense
                    ? "Update expense details."
                    : "Record an agency expense."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-[#5D0124] hover:bg-[#D9BFC3] hover:text-[#70012B]"
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            {/* FORM */}
            <form
              onSubmit={handleSubmit}
              className="space-y-4 p-5"
            >
              {/* TITLE */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Expense Title *
                </label>

                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Video Editor Payment"
                  required
                  className="
                    w-full rounded-xl
                    border border-[#D9BFC3]
                    bg-[#F8F3E7] px-3.5 py-2.5
                    text-sm text-[#25000E]
                    outline-none
                    placeholder:text-[#D9BFC3]
                    focus:border-[#70012B]
                    focus:ring-2
                    focus:ring-[#70012B]/10
                  "
                />
              </div>

              {/* CATEGORY + AMOUNT */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Category *
                  </label>

                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className="
                      w-full rounded-xl
                      border border-[#D9BFC3]
                      bg-[#F8F3E7] px-3.5 py-2.5
                      text-sm text-[#25000E]
                      outline-none
                      focus:border-[#70012B]
                      focus:ring-2
                      focus:ring-[#70012B]/10
                    "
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
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
                    />

                    <input
                      type="number"
                      name="amount"
                      value={form.amount}
                      onChange={handleChange}
                      placeholder="0"
                      min="1"
                      required
                      className="
                        w-full rounded-xl
                        border border-[#D9BFC3]
                        bg-[#F8F3E7] py-2.5 pl-9 pr-3.5
                        text-sm text-[#25000E]
                        outline-none
                        placeholder:text-[#D9BFC3]
                        focus:border-[#70012B]
                        focus:ring-2
                        focus:ring-[#70012B]/10
                      "
                    />
                  </div>
                </div>
              </div>

              {/* DATE + PAID BY */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Date *
                  </label>

                  <div className="relative">
                    <CalendarDays
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
                    />

                    <input
                      type="date"
                      name="date"
                      value={form.date}
                      onChange={handleChange}
                      required
                      className="
                        w-full rounded-xl
                        border border-[#D9BFC3]
                        bg-[#F8F3E7] py-2.5 pl-9 pr-3.5
                        text-sm text-[#25000E]
                        outline-none
                        focus:border-[#70012B]
                        focus:ring-2
                        focus:ring-[#70012B]/10
                      "
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Paid By
                  </label>

                  <select
                    name="paidBy"
                    value={form.paidBy}
                    onChange={handleChange}
                    className="
                      w-full rounded-xl
                      border border-[#D9BFC3]
                      bg-[#F8F3E7] px-3.5 py-2.5
                      text-sm text-[#25000E]
                      outline-none
                      focus:border-[#70012B]
                      focus:ring-2
                      focus:ring-[#70012B]/10
                    "
                  >
                    <option value="Agency">
                      Agency
                    </option>

                    <option value="Personal">
                      Personal
                    </option>
                  </select>
                </div>
              </div>

              {/* RELATED CLIENT */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Related Client
                </label>

                <select
                  value={form.clientId}
                  onChange={handleClientChange}
                  className="
                    w-full rounded-xl
                    border border-[#D9BFC3]
                    bg-[#F8F3E7] px-3.5 py-2.5
                    text-sm text-[#25000E]
                    outline-none
                    focus:border-[#70012B]
                    focus:ring-2
                    focus:ring-[#70012B]/10
                  "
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

                <p className="mt-1.5 text-[11px] text-[#D9BFC3]">
                  Leave this as general agency expense if it is not related to a specific client.
                </p>
              </div>

              {/* NOTES */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Notes
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add expense notes..."
                  rows={4}
                  className="
                    w-full resize-none rounded-xl
                    border border-[#D9BFC3]
                    bg-[#F8F3E7] px-3.5 py-2.5
                    text-sm text-[#25000E]
                    outline-none
                    placeholder:text-[#D9BFC3]
                    focus:border-[#70012B]
                    focus:ring-2
                    focus:ring-[#70012B]/10
                  "
                />
              </div>

              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] px-3 py-2.5 text-xs text-[#25000E]">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* ACTIONS */}
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="
                    rounded-xl
                    border border-[#D9BFC3]
                    bg-[#F8F3E7] px-4 py-2.5
                    text-sm font-medium
                    text-[#70012B]
                    hover:bg-[#F8F3E7]
                    disabled:opacity-50
                  "
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="
                    rounded-xl
                    bg-[#70012B]
                    px-5 py-2.5
                    text-sm font-medium
                    text-[#F8F3E7]
                    hover:bg-[#5D0124]
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                >
                  {saving ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#F8F3E7]/40 border-t-[#F8F3E7]" />
                      Saving...
                    </span>
                  ) : editingExpense ? (
                    "Save Changes"
                  ) : (
                    "Add Expense"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Expenses;