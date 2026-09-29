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
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  IndianRupee,
  CalendarDays,
  Users,
  CheckCircle2,
  Clock3,
  FileText,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { db } from "../firebase/config";

const initialForm = {
  clientId: "",
  clientName: "",
  amount: "",
  dueDate: "",
  status: "Pending",
  paymentDate: "",
  notes: "",
};

function Payments() {
  const [payments, setPayments] = useState([]);
  const [clients, setClients] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingPayment, setEditingPayment] =
    useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  /* --------------------------------
     LOAD PAYMENTS
  -------------------------------- */

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "payments"),
      (snapshot) => {
        const data = snapshot.docs.map((payment) => ({
          id: payment.id,
          ...payment.data(),
        }));

        setPayments(data);
        setError("");
        setLoading(false);
      },
      (error) => {
        console.error("Error loading payments:", error);
        setError("We couldn't load payments right now. Please check your connection and try again.");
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
        setError("We couldn't load your client list. Please refresh and try again.");
      }
    );

    return () => unsubscribe();
  }, []);

  /* --------------------------------
     SUMMARY
  -------------------------------- */

  const totalRevenue = useMemo(() => {
    return payments
      .filter((payment) => payment.status === "Paid")
      .reduce(
        (total, payment) =>
          total + Number(payment.amount || 0),
        0
      );
  }, [payments]);

  const pendingAmount = useMemo(() => {
    return payments
      .filter((payment) => payment.status === "Pending")
      .reduce(
        (total, payment) =>
          total + Number(payment.amount || 0),
        0
      );
  }, [payments]);

  const paidCount = useMemo(() => {
    return payments.filter(
      (payment) => payment.status === "Paid"
    ).length;
  }, [payments]);

  const pendingCount = useMemo(() => {
    return payments.filter(
      (payment) => payment.status === "Pending"
    ).length;
  }, [payments]);

  /* --------------------------------
     FILTER
  -------------------------------- */

  const filteredPayments = useMemo(() => {
    const query = search.toLowerCase().trim();

    return payments
      .filter((payment) => {
        const matchesSearch =
          !query ||
          payment.clientName
            ?.toLowerCase()
            .includes(query) ||
          payment.notes?.toLowerCase().includes(query);

        const matchesStatus =
          statusFilter === "All" ||
          payment.status === statusFilter;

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
  }, [payments, search, statusFilter]);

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

  const getStatusClass = (status) => {
    if (status === "Paid") {
      return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";
    }

    return "border-[#5D0124] bg-[#5D0124] text-[#F8F3E7]";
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

  /* --------------------------------
     MODAL
  -------------------------------- */

  const openAddModal = () => {
    setEditingPayment(null);
    setForm(initialForm);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (payment) => {
    setEditingPayment(payment);
    setFormError("");

    setForm({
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

  const closeModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setEditingPayment(null);
    setForm(initialForm);
    setFormError("");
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

    const selectedClient = clients.find(
      (client) => client.id === clientId
    );

    setForm((previous) => ({
      ...previous,
      clientId,
      clientName: selectedClient?.name || "",
    }));
  };

  /* --------------------------------
     ADD / EDIT
  -------------------------------- */

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.clientId) {
      setFormError("Please select a client.");
      return;
    }

    if (!form.amount || Number(form.amount) <= 0) {
      setFormError("Please enter a valid payment amount.");
      return;
    }

    try {
      setSaving(true);

      const paymentData = {
        clientId: form.clientId,
        clientName: form.clientName,
        amount: Number(form.amount),
        dueDate: form.dueDate,
        status: form.status,
        paymentDate:
          form.status === "Paid"
            ? form.paymentDate ||
              new Date().toISOString().split("T")[0]
            : "",
        notes: form.notes.trim(),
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
    } catch (error) {
      console.error(
        "Error saving payment:",
        error
      );

      setFormError(
        "Something went wrong while saving the payment. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  /* --------------------------------
     DELETE
  -------------------------------- */

  const handleDelete = async (payment) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete this payment for ${payment.clientName}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      await deleteDoc(
        doc(db, "payments", payment.id)
      );
    } catch (error) {
      console.error(
        "Error deleting payment:",
        error
      );

      setError(
        "Something went wrong while deleting the payment. Please try again."
      );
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
            Payments
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            Track client payments, revenue and pending dues.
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
          Add Payment
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 text-[#25000E]">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold">Something went wrong</p>
            <p className="mt-0.5 text-xs leading-relaxed">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D9BFC3] bg-[#F8F3E7] px-3 py-1.5 text-xs font-medium text-[#70012B] hover:bg-[#D9BFC3]"
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>
      )}

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          subtitle="Paid payments"
          icon={IndianRupee}
        />

        <StatCard
          title="Pending Amount"
          value={formatCurrency(pendingAmount)}
          subtitle="Awaiting payment"
          icon={Clock3}
        />

        <StatCard
          title="Paid Payments"
          value={paidCount}
          subtitle="Completed payments"
          icon={CheckCircle2}
        />

        <StatCard
          title="Pending Payments"
          value={pendingCount}
          subtitle="Payments awaiting"
          icon={Users}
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
              placeholder="Search by client or notes..."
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
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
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
            <option value="All">All Payments</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
          </select>
        </div>
      </div>

      {/* PAYMENTS */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            <div className="hidden overflow-hidden rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] shadow-sm md:block">
              <div className="h-12 animate-pulse bg-[#F8F3E7]" />
              <div className="space-y-0 divide-y divide-[#D9BFC3]">
                {[1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="flex gap-5 p-5">
                    <div className="h-4 w-36 animate-pulse rounded bg-[#D9BFC3]" />
                    <div className="h-4 w-24 animate-pulse rounded bg-[#D9BFC3]" />
                    <div className="h-4 w-28 animate-pulse rounded bg-[#D9BFC3]" />
                    <div className="h-5 w-16 animate-pulse rounded-full bg-[#D9BFC3]" />
                    <div className="h-4 w-24 animate-pulse rounded bg-[#D9BFC3]" />
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-3 md:hidden">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-40 animate-pulse rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7]"
                />
              ))}
            </div>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#D9BFC3] text-[#70012B]">
              <Wallet size={22} />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-[#25000E]">
              {payments.length === 0
                ? "No payments yet"
                : "No matching payments"}
            </h3>

            <p className="mt-1 text-xs text-[#5D0124]">
              {payments.length === 0
                ? "Add your first client payment to get started."
                : "Try changing your search or filter."}
            </p>

            {payments.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#70012B] px-4 py-2.5 text-sm font-medium text-[#F8F3E7] hover:bg-[#5D0124]"
              >
                <Plus size={17} />
                Add Payment
              </button>
            )}
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden overflow-hidden rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] shadow-sm md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left">
                  <thead className="border-b border-[#D9BFC3] bg-[#F8F3E7]">
                    <tr>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Client
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Amount
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Due Date
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Status
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Payment Date
                      </th>

                      <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#D9BFC3]">
                    {filteredPayments.map(
                      (payment) => (
                        <tr
                          key={payment.id}
                          className="transition hover:bg-[#F8F3E7]/60"
                        >
                          {/* CLIENT */}
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-[#25000E]">
                              {payment.clientName ||
                                "Unknown client"}
                            </p>

                            {payment.notes && (
                              <p className="mt-1 max-w-[220px] truncate text-xs text-[#D9BFC3]">
                                {payment.notes}
                              </p>
                            )}
                          </td>

                          {/* AMOUNT */}
                          <td className="px-5 py-4">
                            <span className="text-sm font-bold text-[#25000E]">
                              {formatCurrency(
                                payment.amount
                              )}
                            </span>
                          </td>

                          {/* DUE DATE */}
                          <td className="px-5 py-4">
                            <div
                              className={`flex items-center gap-2 text-xs ${
                                isOverdue(payment)
                                  ? "font-medium text-[#70012B]"
                                  : "text-[#5D0124]"
                              }`}
                            >
                              <CalendarDays
                                size={14}
                              />

                              {isOverdue(payment)
                                ? "Overdue · "
                                : ""}

                              {formatDate(
                                payment.dueDate
                              )}
                            </div>
                          </td>

                          {/* STATUS */}
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getStatusClass(
                                payment.status
                              )}`}
                            >
                              {payment.status ||
                                "Pending"}
                            </span>
                          </td>

                          {/* PAYMENT DATE */}
                          <td className="px-5 py-4">
                            <span className="text-xs text-[#5D0124]">
                              {formatDate(
                                payment.paymentDate
                              )}
                            </span>
                          </td>

                          {/* ACTIONS */}
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  openEditModal(
                                    payment
                                  )
                                }
                                className="rounded-lg p-2 text-[#70012B] hover:bg-[#D9BFC3]"
                                aria-label="Edit payment"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleDelete(
                                    payment
                                  )
                                }
                                className="rounded-lg p-2 text-[#70012B] hover:bg-[#D9BFC3]"
                                aria-label="Delete payment"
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
              {filteredPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#25000E]">
                        {payment.clientName ||
                          "Unknown client"}
                      </p>

                      <p className="mt-1 text-lg font-bold text-[#70012B]">
                        {formatCurrency(
                          payment.amount
                        )}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-medium ${getStatusClass(
                        payment.status
                      )}`}
                    >
                      {payment.status ||
                        "Pending"}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#D9BFC3] pt-3">
                    <div
                      className={`flex items-center gap-2 text-xs ${
                        isOverdue(payment)
                          ? "font-medium text-[#70012B]"
                          : "text-[#5D0124]"
                      }`}
                    >
                      <CalendarDays size={14} />

                      <span>
                        Due:{" "}
                        {isOverdue(payment)
                          ? "Overdue · "
                          : ""}
                        {formatDate(
                          payment.dueDate
                        )}
                      </span>
                    </div>

                    {payment.paymentDate && (
                      <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                        <CheckCircle2
                          size={14}
                        />

                        <span>
                          Paid:{" "}
                          {formatDate(
                            payment.paymentDate
                          )}
                        </span>
                      </div>
                    )}

                    {payment.notes && (
                      <div className="flex items-start gap-2 text-xs text-[#5D0124]">
                        <FileText
                          size={14}
                          className="mt-0.5 shrink-0"
                        />

                        <span>
                          {payment.notes}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openEditModal(payment)
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] px-3 py-2.5 text-xs font-medium text-[#70012B] hover:bg-[#F8F3E7]"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(payment)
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
                  {editingPayment
                    ? "Edit Payment"
                    : "Add Payment"}
                </h2>

                <p className="mt-0.5 text-xs text-[#5D0124]">
                  {editingPayment
                    ? "Update payment details."
                    : "Record a client payment."}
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
              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-3 text-xs leading-relaxed text-[#25000E]">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* CLIENT */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Client *
                </label>

                <select
                  value={form.clientId}
                  onChange={handleClientChange}
                  required
                  className="
                    w-full rounded-xl border border-[#D9BFC3]
                    bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                    text-[#25000E] outline-none
                    focus:border-[#70012B]
                    focus:ring-2 focus:ring-[#70012B]/10
                  "
                >
                  <option value="">
                    Select a client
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

              {/* AMOUNT */}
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
                      w-full rounded-xl border border-[#D9BFC3]
                      bg-[#F8F3E7] py-2.5 pl-9 pr-3.5 text-sm
                      text-[#25000E] outline-none
                      placeholder:text-[#D9BFC3]
                      focus:border-[#70012B]
                      focus:ring-2 focus:ring-[#70012B]/10
                    "
                  />
                </div>
              </div>

              {/* DUE DATE + STATUS */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Due Date
                  </label>

                  <div className="relative">
                    <CalendarDays
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
                    />

                    <input
                      type="date"
                      name="dueDate"
                      value={form.dueDate}
                      onChange={handleChange}
                      className="
                        w-full rounded-xl border border-[#D9BFC3]
                        bg-[#F8F3E7] py-2.5 pl-9 pr-3.5 text-sm
                        text-[#25000E] outline-none
                        focus:border-[#70012B]
                        focus:ring-2 focus:ring-[#70012B]/10
                      "
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Status
                  </label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="
                      w-full rounded-xl border border-[#D9BFC3]
                      bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                      text-[#25000E] outline-none
                      focus:border-[#70012B]
                      focus:ring-2 focus:ring-[#70012B]/10
                    "
                  >
                    <option value="Pending">
                      Pending
                    </option>

                    <option value="Paid">
                      Paid
                    </option>
                  </select>
                </div>
              </div>

              {/* PAYMENT DATE */}
              {form.status === "Paid" && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Payment Date
                  </label>

                  <div className="relative">
                    <CalendarDays
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
                    />

                    <input
                      type="date"
                      name="paymentDate"
                      value={form.paymentDate}
                      onChange={handleChange}
                      className="
                        w-full rounded-xl border border-[#D9BFC3]
                        bg-[#F8F3E7] py-2.5 pl-9 pr-3.5 text-sm
                        text-[#25000E] outline-none
                        focus:border-[#70012B]
                        focus:ring-2 focus:ring-[#70012B]/10
                      "
                    />
                  </div>
                </div>
              )}

              {/* NOTES */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Notes
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add payment notes..."
                  rows={4}
                  className="
                    w-full resize-none rounded-xl
                    border border-[#D9BFC3]
                    bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                    text-[#25000E] outline-none
                    placeholder:text-[#D9BFC3]
                    focus:border-[#70012B]
                    focus:ring-2 focus:ring-[#70012B]/10
                  "
                />
              </div>

              {/* ACTIONS */}
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="
                    rounded-xl border border-[#D9BFC3]
                    bg-[#F8F3E7] px-4 py-2.5
                    text-sm font-medium text-[#70012B]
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
                    rounded-xl bg-[#70012B]
                    px-5 py-2.5
                    text-sm font-medium text-[#F8F3E7]
                    hover:bg-[#5D0124]
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                >
                  {saving ? (
                    <span className="inline-flex items-center justify-center gap-2">
                      <RefreshCw size={15} className="animate-spin" />
                      Saving...
                    </span>
                  ) : editingPayment ? (
                    "Save Changes"
                  ) : (
                    "Add Payment"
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

export default Payments;