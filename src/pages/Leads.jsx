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
  UserPlus,
  Users,
  MessageCircle,
  CheckCircle2,
  IndianRupee,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  AtSign,
  CalendarDays,
  BriefcaseBusiness,
  FileText,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { db } from "../firebase/config";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  instagram: "",
  source: "Instagram",
  service: "",
  value: "",
  status: "New",
  followUpDate: "",
  notes: "",
};

const leadStatuses = [
  "New",
  "Contacted",
  "Follow-up",
  "Interested",
  "Converted",
  "Lost",
];

const leadSources = [
  "Instagram",
  "WhatsApp",
  "Referral",
  "Website",
  "Email",
  "Other",
];

function Leads() {
  const [leads, setLeads] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingLead, setEditingLead] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  /* --------------------------------
     LOAD LEADS
  -------------------------------- */

  useEffect(() => {
    setLoading(true);
    setError("");

    const unsubscribe = onSnapshot(
      collection(db, "leads"),

      (snapshot) => {
        const data = snapshot.docs.map((lead) => ({
          id: lead.id,
          ...lead.data(),
        }));

        setLeads(data);
        setLoading(false);
      },

      (snapshotError) => {
        console.error(
          "Error loading leads:",
          snapshotError
        );

        setError(
          "Unable to load leads. Please check your connection and try again."
        );

        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  /* --------------------------------
     SUMMARY
  -------------------------------- */

  const activeLeads = useMemo(() => {
    return leads.filter(
      (lead) =>
        lead.status !== "Converted" &&
        lead.status !== "Lost"
    ).length;
  }, [leads]);

  const interestedLeads = useMemo(() => {
    return leads.filter(
      (lead) => lead.status === "Interested"
    ).length;
  }, [leads]);

  const convertedLeads = useMemo(() => {
    return leads.filter(
      (lead) => lead.status === "Converted"
    ).length;
  }, [leads]);

  const pipelineValue = useMemo(() => {
    return leads
      .filter((lead) => lead.status !== "Lost")
      .reduce(
        (total, lead) =>
          total + Number(lead.value || 0),
        0
      );
  }, [leads]);

  /* --------------------------------
     FILTER
  -------------------------------- */

  const filteredLeads = useMemo(() => {
    const query = search.toLowerCase().trim();

    return leads.filter((lead) => {
      const matchesSearch =
        !query ||
        lead.name?.toLowerCase().includes(query) ||
        lead.email?.toLowerCase().includes(query) ||
        lead.phone?.toLowerCase().includes(query) ||
        lead.instagram?.toLowerCase().includes(query) ||
        lead.service?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "All" ||
        lead.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [leads, search, statusFilter]);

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

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return date;
    }

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getInitials = (name) => {
    if (!name) return "L";

    return name
      .split(" ")
      .map((word) => word.charAt(0))
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "New":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";

      case "Contacted":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";

      case "Follow-up":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";

      case "Interested":
        return "border-[#5D0124] bg-[#5D0124] text-[#F8F3E7]";

      case "Converted":
        return "border-[#4B011D] bg-[#4B011D] text-[#F8F3E7]";

      case "Lost":
        return "border-[#25000E] bg-[#25000E] text-[#F8F3E7]";

      default:
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";
    }
  };

  /* --------------------------------
     MODAL
  -------------------------------- */

  const openAddModal = () => {
    setEditingLead(null);
    setForm(initialForm);
    setIsModalOpen(true);
  };

  const openEditModal = (lead) => {
    setEditingLead(lead);

    setForm({
      name: lead.name || "",
      email: lead.email || "",
      phone: lead.phone || "",
      instagram: lead.instagram || "",
      source: lead.source || "Instagram",
      service: lead.service || "",
      value: lead.value || "",
      status: lead.status || "New",
      followUpDate: lead.followUpDate || "",
      notes: lead.notes || "",
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setEditingLead(null);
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

  /* --------------------------------
     ADD / EDIT
  -------------------------------- */

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Please enter the lead name.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const leadData = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        instagram: form.instagram.trim(),
        source: form.source,
        service: form.service.trim(),
        value: Number(form.value || 0),
        status: form.status,
        followUpDate: form.followUpDate,
        notes: form.notes.trim(),
      };

      if (editingLead) {
        await updateDoc(
          doc(db, "leads", editingLead.id),
          {
            ...leadData,
            updatedAt: serverTimestamp(),
          }
        );
      } else {
        await addDoc(collection(db, "leads"), {
          ...leadData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setIsModalOpen(false);
      setEditingLead(null);
      setForm(initialForm);
    } catch (submitError) {
      console.error(
        "Error saving lead:",
        submitError
      );

      setError(
        "Unable to save the lead. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  /* --------------------------------
     DELETE
  -------------------------------- */

  const handleDelete = async (lead) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${lead.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");

      await deleteDoc(
        doc(db, "leads", lead.id)
      );
    } catch (deleteError) {
      console.error(
        "Error deleting lead:",
        deleteError
      );

      setError(
        "Unable to delete the lead. Please try again."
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

  /* --------------------------------
     LOADING STATE
  -------------------------------- */

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="mb-6">
          <p className="text-sm font-medium text-[#D9BFC3]">
            Lead Management
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Leads
          </h1>

          <p className="mt-1 text-sm text-[#5D0120]">
            Track prospects, follow-ups and potential clients.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5"
            >
              <div className="h-4 w-24 rounded bg-[#D9BFC3]" />
              <div className="mt-4 h-8 w-20 rounded bg-[#D9BFC3]" />
              <div className="mt-2 h-3 w-28 rounded bg-[#D9BFC3]" />
            </div>
          ))}
        </div>

        <div className="mt-6 h-80 animate-pulse rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7]" />

        <div className="mt-5 flex items-center justify-center gap-2 text-sm text-[#5D0124]">
          <RefreshCw
            size={16}
            className="animate-spin text-[#70012B]"
          />
          Loading leads...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1600px]">

      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#D9BFC3]">
            Lead Management
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Leads
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            Track prospects, follow-ups and potential clients.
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
          Add Lead
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 text-[#25000E]">
          <AlertCircle
            size={20}
            className="mt-0.5 shrink-0"
          />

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

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Leads"
          value={activeLeads}
          subtitle="Not converted or lost"
          icon={Users}
        />

        <StatCard
          title="Interested"
          value={interestedLeads}
          subtitle="High-intent prospects"
          icon={MessageCircle}
        />

        <StatCard
          title="Converted"
          value={convertedLeads}
          subtitle="Successfully converted"
          icon={CheckCircle2}
        />

        <StatCard
          title="Pipeline Value"
          value={formatCurrency(pipelineValue)}
          subtitle="Potential value"
          icon={IndianRupee}
        />
      </div>

      {/* SEARCH / FILTER */}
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
              placeholder="Search by name, email, phone, Instagram or service..."
              className="
                w-full rounded-xl
                border border-[#D9BFC3]
                bg-[#F8F3E7]
                py-2.5 pl-10 pr-4
                text-sm text-[#25000E]
                outline-none
                placeholder:text-[#5D0124]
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
            <option value="All">
              All Statuses
            </option>

            {leadStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* CONTENT */}
      <div className="mt-6">
        {filteredLeads.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9BFC3] bg-[#F8F3E7] p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D9BFC3] text-[#70012B]">
              <UserPlus size={25} />
            </div>

            <h3 className="mt-4 text-base font-semibold text-[#25000E]">
              {leads.length === 0
                ? "No leads yet"
                : "No matching leads"}
            </h3>

            <p className="mx-auto mt-1 max-w-sm text-sm text-[#5D0124]">
              {leads.length === 0
                ? "Add your first lead to get started."
                : "Try changing your search or filter."}
            </p>

            {leads.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#70012B] px-4 py-2.5 text-sm font-medium text-[#F8F3E7] hover:bg-[#5D0124]"
              >
                <Plus size={17} />
                Add Lead
              </button>
            )}
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden overflow-hidden rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] shadow-sm md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-left">
                  <thead className="border-b border-[#D9BFC3] bg-[#F8F3E7]">
                    <tr>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Lead
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Contact
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Service
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Value
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Status
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Follow-up
                      </th>

                      <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#D9BFC3]">
                    {filteredLeads.map((lead) => (
                      <tr
                        key={lead.id}
                        className="transition hover:bg-[#F8F3E7]/60"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9BFC3] text-xs font-bold text-[#70012B]">
                              {getInitials(lead.name)}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#25000E]">
                                {lead.name}
                              </p>

                              <p className="mt-0.5 text-xs text-[#5D0124]">
                                {lead.source ||
                                  "Unknown source"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <div className="space-y-1">
                            {lead.email && (
                              <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                                <Mail size={13} />

                                <span className="max-w-[180px] truncate">
                                  {lead.email}
                                </span>
                              </div>
                            )}

                            {lead.phone && (
                              <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                                <Phone size={13} />
                                <span>
                                  {lead.phone}
                                </span>
                              </div>
                            )}

                            {lead.instagram && (
                              <div className="flex items-center gap-2 text-xs text-[#70012B]">
                                <AtSign size={13} />

                                <span className="max-w-[150px] truncate">
                                  {lead.instagram}
                                </span>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm text-[#25000E]">
                            {lead.service || "—"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm font-semibold text-[#25000E]">
                            {formatCurrency(lead.value)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getStatusClass(
                              lead.status
                            )}`}
                          >
                            {lead.status || "New"}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-xs text-[#5D0124]">
                            {formatDate(
                              lead.followUpDate
                            )}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openEditModal(lead)
                              }
                              className="rounded-lg p-2 text-[#70012B] transition hover:bg-[#D9BFC3]"
                              aria-label="Edit lead"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDelete(lead)
                              }
                              className="rounded-lg p-2 text-[#70012B] transition hover:bg-[#D9BFC3]"
                              aria-label="Delete lead"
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
            </div>

            {/* MOBILE CARDS */}
            <div className="space-y-3 md:hidden">
              {filteredLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#D9BFC3] text-xs font-bold text-[#70012B]">
                        {getInitials(lead.name)}
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-[#25000E]">
                          {lead.name}
                        </h3>

                        <p className="mt-0.5 text-xs text-[#5D0124]">
                          {lead.source ||
                            "Unknown source"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-medium ${getStatusClass(
                        lead.status
                      )}`}
                    >
                      {lead.status || "New"}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#D9BFC3] pt-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-[#D9BFC3]">
                        Service
                      </p>

                      <p className="mt-1 truncate text-xs font-medium text-[#25000E]">
                        {lead.service || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] uppercase tracking-wide text-[#D9BFC3]">
                        Value
                      </p>

                      <p className="mt-1 text-xs font-semibold text-[#25000E]">
                        {formatCurrency(lead.value)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    {lead.email && (
                      <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                        <Mail size={14} />

                        <span className="truncate">
                          {lead.email}
                        </span>
                      </div>
                    )}

                    {lead.phone && (
                      <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                        <Phone size={14} />
                        <span>{lead.phone}</span>
                      </div>
                    )}

                    {lead.instagram && (
                      <div className="flex items-center gap-2 text-xs text-[#70012B]">
                        <AtSign size={14} />

                        <span className="truncate">
                          {lead.instagram}
                        </span>
                      </div>
                    )}

                    {lead.followUpDate && (
                      <div className="flex items-center gap-2 text-xs text-[#5D0124]">
                        <CalendarDays size={14} />

                        <span>
                          Follow-up:{" "}
                          {formatDate(
                            lead.followUpDate
                          )}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openEditModal(lead)
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] px-3 py-2.5 text-xs font-medium text-[#70012B] hover:bg-[#F8F3E7]"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(lead)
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
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#25000E]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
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
                  {editingLead
                    ? "Edit Lead"
                    : "Add Lead"}
                </h2>

                <p className="mt-0.5 text-xs text-[#5D0124]">
                  {editingLead
                    ? "Update lead information."
                    : "Add a new prospect to your pipeline."}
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

              {/* NAME */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Lead Name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Rahul Sharma"
                  required
                  className="
                    w-full rounded-xl border border-[#D9BFC3]
                    bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                    text-[#25000E] outline-none
                    placeholder:text-[#D9BFC3]
                    focus:border-[#70012B]
                    focus:ring-2 focus:ring-[#70012B]/10
                  "
                />
              </div>

              {/* EMAIL + PHONE */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Email
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="lead@email.com"
                    className="
                      w-full rounded-xl border border-[#D9BFC3]
                      bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                      text-[#25000E] outline-none
                      placeholder:text-[#D9BFC3]
                      focus:border-[#70012B]
                      focus:ring-2 focus:ring-[#70012B]/10
                    "
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Phone
                  </label>

                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91..."
                    className="
                      w-full rounded-xl border border-[#D9BFC3]
                      bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                      text-[#25000E] outline-none
                      placeholder:text-[#D9BFC3]
                      focus:border-[#70012B]
                      focus:ring-2 focus:ring-[#70012B]/10
                    "
                  />
                </div>
              </div>

              {/* INSTAGRAM */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Instagram
                </label>

                <div className="relative">
                  <AtSign
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
                  />

                  <input
                    type="text"
                    name="instagram"
                    value={form.instagram}
                    onChange={handleChange}
                    placeholder="instagramhandle"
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

              {/* SOURCE + SERVICE */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Source
                  </label>

                  <select
                    name="source"
                    value={form.source}
                    onChange={handleChange}
                    className="
                      w-full rounded-xl border border-[#D9BFC3]
                      bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                      text-[#25000E] outline-none
                      focus:border-[#70012B]
                      focus:ring-2 focus:ring-[#70012B]/10
                    "
                  >
                    {leadSources.map((source) => (
                      <option
                        key={source}
                        value={source}
                      >
                        {source}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Service
                  </label>

                  <div className="relative">
                    <BriefcaseBusiness
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
                    />

                    <input
                      type="text"
                      name="service"
                      value={form.service}
                      onChange={handleChange}
                      placeholder="Social Media"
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
              </div>

              {/* VALUE + STATUS */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Potential Value
                  </label>

                  <div className="relative">
                    <IndianRupee
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
                    />

                    <input
                      type="number"
                      name="value"
                      value={form.value}
                      onChange={handleChange}
                      placeholder="0"
                      min="0"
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
                    {leadStatuses.map((status) => (
                      <option
                        key={status}
                        value={status}
                      >
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* FOLLOW UP */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Follow-up Date
                </label>

                <div className="relative">
                  <CalendarDays
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
                  />

                  <input
                    type="date"
                    name="followUpDate"
                    value={form.followUpDate}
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

              {/* NOTES */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Notes
                </label>

                <div className="relative">
                  <FileText
                    size={16}
                    className="absolute left-3 top-3 text-[#D9BFC3]"
                  />

                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="Add any useful notes..."
                    rows={4}
                    className="
                      w-full resize-none rounded-xl
                      border border-[#D9BFC3]
                      bg-[#F8F3E7] py-2.5 pl-9 pr-3.5 text-sm
                      text-[#25000E] outline-none
                      placeholder:text-[#D9BFC3]
                      focus:border-[#70012B]
                      focus:ring-2 focus:ring-[#70012B]/10
                    "
                  />
                </div>
              </div>

              {/* ACTIONS */}
              <div className="flex flex-col-reverse gap-2 border-t border-[#D9BFC3] pt-4 sm:flex-row sm:justify-end">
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
                    inline-flex items-center justify-center gap-2
                    rounded-xl bg-[#70012B]
                    px-5 py-2.5
                    text-sm font-medium text-[#F8F3E7]
                    hover:bg-[#5D0124]
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                >
                  {saving && (
                    <RefreshCw
                      size={15}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : editingLead
                    ? "Save Changes"
                    : "Add Lead"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Leads;