import { useEffect, useMemo, useState } from "react";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import {
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  AtSign,
  IndianRupee,
  RefreshCw,
  CalendarCheck2,
} from "lucide-react";

import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  instagram: "",
  service: "",
  monthlyFee: "",
  paymentStatus: "Pending",
  notes: "",
};

function Clients() {
  const { role } = useAuth();
  const isAdmin = role === "ADMIN";
  const isEditor = role === "EDITOR";

  const [clients, setClients] = useState([]);
  const [clientPrivate, setClientPrivate] = useState({});
  const [editorialProgress, setEditorialProgress] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("All");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [progressSaving, setProgressSaving] = useState({});

  // --------------------------------------------------
  // CLIENTS
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "clients"),
      (snapshot) => {
        setClients(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );

        setLoading(false);
        setError("");
      },
      (snapshotError) => {
        console.error("Error loading clients:", snapshotError);
        setError("Unable to load clients. Please try again.");
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // PRIVATE CLIENT DATA — ADMIN ONLY
  // --------------------------------------------------

  useEffect(() => {
    if (!isAdmin) {
      setClientPrivate({});
      return undefined;
    }

    const unsubscribe = onSnapshot(
      collection(db, "clientPrivate"),
      (snapshot) => {
        const privateData = {};

        snapshot.docs.forEach((item) => {
          privateData[item.id] = item.data();
        });

        setClientPrivate(privateData);
      },
      (privateError) => {
        console.error(
          "Error loading private client data:",
          privateError
        );
      }
    );

    return unsubscribe;
  }, [isAdmin]);

  // --------------------------------------------------
  // WORK DONE
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "editorialProgress"),
      (snapshot) => {
        const progress = {};

        snapshot.docs.forEach((item) => {
          const data = item.data();

          // Client progress records use clientId.
          if (data.clientId) {
            progress[data.clientId] = {
              workDone: data.workDone === true,
            };
          }
        });

        setEditorialProgress(progress);
      },
      (progressError) => {
        console.error(
          "Error loading work status:",
          progressError
        );
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // FILTER
  // --------------------------------------------------

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase();

    return clients.filter((client) => {
      const matchesSearch =
        !query ||
        client.name?.toLowerCase().includes(query) ||
        client.email?.toLowerCase().includes(query) ||
        client.phone?.toLowerCase().includes(query) ||
        client.instagram?.toLowerCase().includes(query) ||
        client.service?.toLowerCase().includes(query);

      const privateRecord = clientPrivate[client.id];

      const paymentStatus =
        privateRecord?.paymentStatus ||
        client.paymentStatus ||
        "Pending";

      const matchesPayment =
        !isAdmin ||
        paymentFilter === "All" ||
        paymentStatus === paymentFilter;

      return matchesSearch && matchesPayment;
    });
  }, [
    clients,
    clientPrivate,
    search,
    paymentFilter,
    isAdmin,
  ]);

  // --------------------------------------------------
  // SUMMARY
  // --------------------------------------------------

  const activeClients = useMemo(() => {
    return clients.filter(
      (client) =>
        client.status !== "Inactive" &&
        client.status !== "inactive"
    );
  }, [clients]);

  const completedClientWork = useMemo(() => {
    return clients.filter(
      (client) =>
        editorialProgress[client.id]?.workDone === true
    ).length;
  }, [clients, editorialProgress]);

  const leftClientWork = useMemo(() => {
    return clients.filter(
      (client) =>
        editorialProgress[client.id]?.workDone !== true
    ).length;
  }, [clients, editorialProgress]);

  const totalMonthlyRevenue = useMemo(() => {
    if (!isAdmin) return 0;

    return clients.reduce((total, client) => {
      const privateRecord = clientPrivate[client.id];

      return (
        total +
        Number(
          privateRecord?.monthlyFee ??
            client.monthlyFee ??
            0
        )
      );
    }, 0);
  }, [clients, clientPrivate, isAdmin]);

  const paidClients = useMemo(() => {
    if (!isAdmin) return 0;

    return clients.filter((client) => {
      const privateRecord = clientPrivate[client.id];

      return (
        privateRecord?.paymentStatus ||
        client.paymentStatus
      ) === "Paid";
    }).length;
  }, [clients, clientPrivate, isAdmin]);

  const pendingClients = useMemo(() => {
    if (!isAdmin) return 0;

    return clients.filter((client) => {
      const privateRecord = clientPrivate[client.id];

      return (
        privateRecord?.paymentStatus ||
        client.paymentStatus
      ) === "Pending";
    }).length;
  }, [clients, clientPrivate, isAdmin]);

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount || 0));
  };

  // --------------------------------------------------
  // WORK DONE
  // --------------------------------------------------

  const toggleWorkDone = async (clientId) => {
    if (!isEditor) return;

    const currentValue =
      editorialProgress[clientId]?.workDone === true;

    try {
      setProgressSaving((previous) => ({
        ...previous,
        [clientId]: true,
      }));

      await setDoc(
        doc(db, "editorialProgress", clientId),
        {
          clientId,
          workDone: !currentValue,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (progressError) {
      console.error(
        "Error updating client work status:",
        progressError
      );

      setError(
        "Unable to update the work status. Please try again."
      );
    } finally {
      setProgressSaving((previous) => ({
        ...previous,
        [clientId]: false,
      }));
    }
  };

  // --------------------------------------------------
  // ADMIN MODAL
  // --------------------------------------------------

  const openAddModal = () => {
    if (!isAdmin) return;

    setEditingClient(null);
    setForm(initialForm);
    setIsModalOpen(true);
  };

  const openEditModal = (client) => {
    if (!isAdmin) return;

    const privateRecord = clientPrivate[client.id] || {};

    setEditingClient(client);

    setForm({
      name: client.name || "",
      email: client.email || "",
      phone: client.phone || "",
      instagram: client.instagram || "",
      service: client.service || "",
      monthlyFee:
        privateRecord.monthlyFee ??
        client.monthlyFee ??
        "",
      paymentStatus:
        privateRecord.paymentStatus ||
        client.paymentStatus ||
        "Pending",
      notes: client.notes || "",
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setEditingClient(null);
    setForm(initialForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // --------------------------------------------------
  // ADMIN SAVE
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!isAdmin || !form.name.trim()) return;

    try {
      setSaving(true);
      setError("");

      const clientData = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        instagram: form.instagram.trim(),
        service: form.service.trim(),
        notes: form.notes.trim(),
        updatedAt: serverTimestamp(),
      };

      let clientId;

      if (editingClient) {
        clientId = editingClient.id;

        await updateDoc(
          doc(db, "clients", clientId),
          clientData
        );
      } else {
        const newClient = await addDoc(
          collection(db, "clients"),
          {
            ...clientData,
            createdAt: serverTimestamp(),
          }
        );

        clientId = newClient.id;
      }

      await setDoc(
        doc(db, "clientPrivate", clientId),
        {
          monthlyFee: Number(form.monthlyFee || 0),
          paymentStatus: form.paymentStatus,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      closeModal();
    } catch (submitError) {
      console.error(
        "Error saving client:",
        submitError
      );

      setError(
        "Unable to save the client. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // ADMIN DELETE
  // --------------------------------------------------

  const handleDelete = async (clientId) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this client?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await deleteDoc(
        doc(db, "clients", clientId)
      );

      await deleteDoc(
        doc(db, "clientPrivate", clientId)
      );
    } catch (deleteError) {
      console.error(
        "Error deleting client:",
        deleteError
      );

      setError(
        "Unable to delete the client. Please try again."
      );
    }
  };

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="w-full">
        <div className="mb-6">
          <p className="text-sm font-medium text-[#D9BFC3]">
            {isEditor ? "Editorial Work" : "Workspace"}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Clients
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            {isEditor
              ? "View clients and mark your work as done."
              : "Manage agency clients and billing."}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5"
            >
              <div className="h-4 w-24 rounded bg-[#D9BFC3]" />
              <div className="mt-4 h-8 w-16 rounded bg-[#D9BFC3]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <div className="w-full">
      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#D9BFC3]">
            {isEditor ? "Editorial Work" : "Workspace"}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Clients
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            {isEditor
              ? "View the client, service and work status."
              : "Manage your agency clients and billing."}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#70012B] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#5D0124] sm:w-auto"
          >
            <Plus size={18} />
            Add Client
          </button>
        )}
      </div>

      {/* ERROR */}
      {error && (
        <div className="mb-5 rounded-2xl border border-[#70012B] bg-[#380116] px-4 py-3">
          <p className="text-sm font-semibold text-[#FFFFFF]">
            Something went wrong
          </p>

          <p className="mt-1 text-xs text-[#D9BFC3]">
            {error}
          </p>
        </div>
      )}

      {/* EDITOR SUMMARY */}
      {isEditor && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm font-medium text-[#5D0124]">
              Total Clients
            </p>

            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {clients.length}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Clients available for editorial work
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm font-medium text-[#5D0124]">
              Completed
            </p>

            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {completedClientWork}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Client work marked done
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm font-medium text-[#5D0124]">
              Left
            </p>

            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {leftClientWork}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Client work still pending
            </p>
          </div>
        </div>
      )}

      {/* ADMIN SUMMARY */}
      {isAdmin && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#70012B] bg-[#70012B] p-5 text-[#FFFFFF]">
            <p className="text-sm text-[#D9BFC3]">
              Total Clients
            </p>

            <p className="mt-2 text-3xl font-bold">
              {clients.length}
            </p>

            <p className="mt-1 text-xs text-[#D9BFC3]">
              All agency clients
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm text-[#5D0124]">
              Active Clients
            </p>

            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {activeClients.length}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Currently active
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm text-[#5D0124]">
              Monthly Revenue
            </p>

            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {formatCurrency(totalMonthlyRevenue)}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              From client retainers
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm text-[#5D0124]">
              Payments
            </p>

            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {paidClients} / {pendingClients}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Paid / Pending
            </p>
          </div>
        </div>
      )}

      {/* SEARCH */}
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
                isEditor
                  ? "Search clients..."
                  : "Search clients..."
              }
              className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] py-2.5 pl-10 pr-4 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B]"
            />
          </div>

          {isAdmin && (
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
          )}
        </div>
      </div>

      {/* EDITOR CLIENT LIST */}
      {isEditor && (
        <div className="mt-6 space-y-4">
          {filteredClients.length === 0 ? (
            <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-10 text-center">
              <Users
                size={24}
                className="mx-auto text-[#5D0124]"
              />

              <p className="mt-2 text-sm font-semibold text-[#25000E]">
                No clients found
              </p>

              <p className="mt-1 text-xs text-[#5D0124]">
                Try changing your search.
              </p>
            </div>
          ) : (
            filteredClients.map((client) => {
              const workDone =
                editorialProgress[client.id]?.workDone === true;

              return (
                <div
                  key={client.id}
                  className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5D0124]">
                        Client
                      </p>

                      <h2 className="mt-1 text-base font-bold text-[#25000E]">
                        {client.name || "Unnamed client"}
                      </h2>

                      <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                        <p className="flex items-center gap-2 text-[#5D0124]">
                          <AtSign size={14} />
                          <span className="truncate">
                            {client.instagram || "—"}
                          </span>
                        </p>

                        <p className="flex items-center gap-2 text-[#5D0124]">
                          <Phone size={14} />
                          <span>{client.phone || "—"}</span>
                        </p>

                        <p className="text-[#5D0124]">
                          <span className="font-semibold">
                            Service:
                          </span>{" "}
                          {client.service || "—"}
                        </p>
                      </div>
                    </div>

                    <label className="flex shrink-0 cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-4 py-3 sm:min-w-[180px]">
                      <div>
                        <p className="text-xs font-semibold text-[#25000E]">
                          Work Done
                        </p>

                        <p className="mt-0.5 text-[10px] text-[#5D0124]">
                          {workDone
                            ? "Completed"
                            : "Still pending"}
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={workDone}
                        onChange={() =>
                          toggleWorkDone(client.id)
                        }
                        disabled={
                          progressSaving[client.id]
                        }
                        className="h-5 w-5 cursor-pointer accent-[#70012B]"
                      />
                    </label>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ADMIN CLIENT TABLE/CARDS */}
      {isAdmin && (
        <div className="mt-6">
          {filteredClients.length === 0 ? (
            <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-10 text-center">
              <Users
                size={24}
                className="mx-auto text-[#5D0124]"
              />

              <p className="mt-2 text-sm font-semibold text-[#25000E]">
                No clients found
              </p>
            </div>
          ) : (
            <>
              {/* Desktop */}
              <div className="hidden overflow-hidden rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] md:block">
                <div className="grid grid-cols-[1.2fr_1.2fr_1fr_0.9fr_0.8fr_auto] border-b border-[#D9BFC3] bg-[#FFFFFF] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5D0124]">
                  <span>Client</span>
                  <span>Contact</span>
                  <span>Service</span>
                  <span>Monthly Fee</span>
                  <span>Payment</span>
                  <span>Actions</span>
                </div>

                {filteredClients.map((client) => {
                  const privateRecord =
                    clientPrivate[client.id] || {};

                  const monthlyFee =
                    privateRecord.monthlyFee ??
                    client.monthlyFee ??
                    0;

                  const paymentStatus =
                    privateRecord.paymentStatus ||
                    client.paymentStatus ||
                    "Pending";

                  return (
                    <div
                      key={client.id}
                      className="grid grid-cols-[1.2fr_1.2fr_1fr_0.9fr_0.8fr_auto] items-center border-b border-[#D9BFC3] px-5 py-4 last:border-b-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#25000E]">
                          {client.name || "Unnamed"}
                        </p>

                        {client.instagram && (
                          <p className="mt-1 text-xs text-[#5D0124]">
                            @{client.instagram}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1 text-xs text-[#5D0124]">
                        <p>{client.email || "—"}</p>
                        <p>{client.phone || "—"}</p>
                      </div>

                      <p className="text-xs font-medium text-[#25000E]">
                        {client.service || "—"}
                      </p>

                      <p className="text-xs font-semibold text-[#25000E]">
                        {formatCurrency(monthlyFee)}
                      </p>

                      <span className="w-fit rounded-full border border-[#D9BFC3] bg-[#FFFFFF] px-2.5 py-1 text-[10px] font-semibold text-[#70012B]">
                        {paymentStatus}
                      </span>

                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            openEditModal(client)
                          }
                          className="rounded-lg p-2 text-[#70012B] hover:bg-[#FFFFFF]"
                          aria-label="Edit client"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(client.id)
                          }
                          className="rounded-lg p-2 text-[#70012B] hover:bg-[#FFFFFF]"
                          aria-label="Delete client"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Mobile */}
              <div className="space-y-3 md:hidden">
                {filteredClients.map((client) => {
                  const privateRecord =
                    clientPrivate[client.id] || {};

                  const monthlyFee =
                    privateRecord.monthlyFee ??
                    client.monthlyFee ??
                    0;

                  const paymentStatus =
                    privateRecord.paymentStatus ||
                    client.paymentStatus ||
                    "Pending";

                  return (
                    <div
                      key={client.id}
                      className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-base font-semibold text-[#25000E]">
                            {client.name || "Unnamed"}
                          </p>

                          <p className="mt-1 text-xs text-[#5D0124]">
                            {client.service || "No service"}
                          </p>
                        </div>

                        <span className="rounded-full border border-[#D9BFC3] bg-[#FFFFFF] px-2.5 py-1 text-[10px] font-semibold text-[#70012B]">
                          {paymentStatus}
                        </span>
                      </div>

                      <div className="mt-4 space-y-2 text-xs text-[#5D0124]">
                        <p className="flex items-center gap-2">
                          <Mail size={14} />
                          {client.email || "—"}
                        </p>

                        <p className="flex items-center gap-2">
                          <Phone size={14} />
                          {client.phone || "—"}
                        </p>

                        <p className="flex items-center gap-2">
                          <IndianRupee size={14} />
                          {formatCurrency(monthlyFee)}
                        </p>
                      </div>

                      <div className="mt-4 flex justify-end gap-2 border-t border-[#D9BFC3] pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            openEditModal(client)
                          }
                          className="flex items-center gap-1.5 rounded-lg border border-[#D9BFC3] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#70012B]"
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(client.id)
                          }
                          className="rounded-lg border border-[#D9BFC3] bg-[#FFFFFF] p-2 text-[#70012B]"
                          aria-label="Delete client"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* ADMIN MODAL */}
      {isAdmin && isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#130007]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-[#F8F3E7] shadow-2xl sm:max-w-xl sm:rounded-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#D9BFC3] bg-[#F8F3E7] px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-[#25000E]">
                  {editingClient
                    ? "Edit Client"
                    : "Add Client"}
                </h2>

                <p className="mt-1 text-xs text-[#5D0124]">
                  Manage client details and billing.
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

            <form
              onSubmit={handleSubmit}
              className="space-y-4 p-5"
            >
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#25000E]">
                  Client Name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#25000E]">
                    Email
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#25000E]">
                    Phone
                  </label>

                  <input
                    type="text"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#25000E]">
                    Instagram
                  </label>

                  <input
                    type="text"
                    name="instagram"
                    value={form.instagram}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#25000E]">
                    Service
                  </label>

                  <input
                    type="text"
                    name="service"
                    value={form.service}
                    onChange={handleChange}
                    placeholder="e.g. Social Media Management"
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#25000E]">
                    Monthly Fee
                  </label>

                  <input
                    type="number"
                    min="0"
                    name="monthlyFee"
                    value={form.monthlyFee}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#25000E]">
                    Payment Status
                  </label>

                  <select
                    name="paymentStatus"
                    value={form.paymentStatus}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#25000E]">
                  Notes
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={4}
                  className="w-full resize-none rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-[#D9BFC3] pt-4 sm:flex-row sm:justify-end">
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
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#70012B] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#5D0124] disabled:opacity-60"
                >
                  {saving && (
                    <RefreshCw
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : editingClient
                    ? "Update Client"
                    : "Add Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Clients;
