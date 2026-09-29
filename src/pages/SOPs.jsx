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
  BookOpen,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  FileText,
  Tag,
  Clock3,
  ExternalLink,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { db } from "../firebase/config";

const initialForm = {
  title: "",
  category: "General",
  description: "",
  steps: "",
  resourceUrl: "",
  status: "Active",
};

const categories = [
  "General",
  "Client Onboarding",
  "Content",
  "Design",
  "Social Media",
  "Payments",
  "Communication",
  "Operations",
];

const statuses = ["Active", "Archived"];

function SOPs() {
  const [sops, setSops] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingSop, setEditingSop] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] =
    useState("All");
  const [statusFilter, setStatusFilter] =
    useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  /* --------------------------------
     LOAD SOPS
  -------------------------------- */

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "sops"),
      (snapshot) => {
        const data = snapshot.docs.map((sop) => ({
          id: sop.id,
          ...sop.data(),
        }));

        setSops(data);
        setError("");
        setLoading(false);
      },
      (error) => {
        console.error("Error loading SOPs:", error);
        setError("Unable to load SOPs right now. Please refresh and try again.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  /* --------------------------------
     SUMMARY
  -------------------------------- */

  const activeSops = useMemo(() => {
    return sops.filter(
      (sop) =>
        sop.status === "Active" || !sop.status
    ).length;
  }, [sops]);

  const archivedSops = useMemo(() => {
    return sops.filter(
      (sop) => sop.status === "Archived"
    ).length;
  }, [sops]);

  const categoryCount = useMemo(() => {
    return new Set(
      sops
        .filter((sop) => sop.status !== "Archived")
        .map((sop) => sop.category)
        .filter(Boolean)
    ).size;
  }, [sops]);

  /* --------------------------------
     FILTER
  -------------------------------- */

  const filteredSops = useMemo(() => {
    const query = search.toLowerCase().trim();

    return sops
      .filter((sop) => {
        const matchesSearch =
          !query ||
          sop.title
            ?.toLowerCase()
            .includes(query) ||
          sop.category
            ?.toLowerCase()
            .includes(query) ||
          sop.description
            ?.toLowerCase()
            .includes(query) ||
          sop.steps
            ?.toLowerCase()
            .includes(query);

        const matchesCategory =
          categoryFilter === "All" ||
          sop.category === categoryFilter;

        const matchesStatus =
          statusFilter === "All" ||
          sop.status === statusFilter;

        return (
          matchesSearch &&
          matchesCategory &&
          matchesStatus
        );
      })
      .sort((a, b) =>
        (a.title || "").localeCompare(
          b.title || ""
        )
      );
  }, [
    sops,
    search,
    categoryFilter,
    statusFilter,
  ]);

  /* --------------------------------
     HELPERS
  -------------------------------- */

  const getCategoryClass = () => {
    return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";
  };

  const getStatusClass = (status) => {
    if (status === "Archived") {
      return "border-[#D9BFC3] bg-[#D9BFC3] text-[#5D0124]";
    }

    return "border-[#70012B] bg-[#70012B] text-[#F8F3E7]";
  };

  const getStepPreview = (steps) => {
    if (!steps) return "No steps added yet.";

    const firstStep = steps
      .split("\n")
      .map((step) => step.trim())
      .find(Boolean);

    return firstStep || "No steps added yet.";
  };

  /* --------------------------------
     MODAL
  -------------------------------- */

  const openAddModal = () => {
    setEditingSop(null);
    setForm(initialForm);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (sop) => {
    setEditingSop(sop);
    setFormError("");

    setForm({
      title: sop.title || "",
      category: sop.category || "General",
      description: sop.description || "",
      steps: sop.steps || "",
      resourceUrl: sop.resourceUrl || "",
      status: sop.status || "Active",
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setFormError("");
    setEditingSop(null);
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

    if (!form.title.trim()) {
      setFormError("Please enter an SOP title.");
      return;
    }

    setFormError("");
    setError("");

    try {
      setSaving(true);

      const sopData = {
        title: form.title.trim(),
        category: form.category,
        description: form.description.trim(),
        steps: form.steps.trim(),
        resourceUrl: form.resourceUrl.trim(),
        status: form.status,
      };

      if (editingSop) {
        await updateDoc(
          doc(db, "sops", editingSop.id),
          {
            ...sopData,
            updatedAt: serverTimestamp(),
          }
        );
      } else {
        await addDoc(collection(db, "sops"), {
          ...sopData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      closeModal();
    } catch (error) {
      console.error(
        "Error saving SOP:",
        error
      );

      setFormError("Something went wrong while saving the SOP. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  /* --------------------------------
     DELETE
  -------------------------------- */

  const handleDelete = async (sop) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${sop.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(sop.id);
      setError("");
      await deleteDoc(doc(db, "sops", sop.id));
    } catch (error) {
      console.error(
        "Error deleting SOP:",
        error
      );

      setError("Something went wrong while deleting the SOP. Please try again.");
    } finally {
      setDeletingId(null);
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
    <div className="min-h-[132px] rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#5D0124]">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-[#25000E] sm:text-3xl">
            {value}
          </p>

          <p className="mt-1 text-xs text-[#5D0124]/70">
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
            Agency Operations
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            SOPs
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            Keep your agency processes organized and easy to follow.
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
          Add SOP
        </button>
      </div>

      {error && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[#D9BFC3] bg-[#5D0124] p-4 text-[#F8F3E7] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] px-3 py-2 text-xs font-medium text-[#70012B] hover:bg-[#D9BFC3]"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      )}

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active SOPs"
          value={activeSops}
          subtitle="Currently in use"
          icon={BookOpen}
        />

        <StatCard
          title="Archived"
          value={archivedSops}
          subtitle="No longer active"
          icon={Clock3}
        />

        <StatCard
          title="Categories"
          value={categoryCount}
          subtitle="Active SOP categories"
          icon={Tag}
        />

        <StatCard
          title="Total Documents"
          value={sops.length}
          subtitle="All SOP records"
          icon={FileText}
        />
      </div>

      {/* SEARCH + FILTER */}
      <div className="mt-6 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row">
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
              placeholder="Search SOPs..."
              className="
                w-full rounded-xl
                border border-[#D9BFC3]
                bg-white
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
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value)
            }
            className="
              rounded-xl
              border border-[#D9BFC3]
              bg-white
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

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            className="
              rounded-xl
              border border-[#D9BFC3]
              bg-white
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

            {statuses.map((status) => (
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

      {/* SOP LIST */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            <div className="hidden overflow-hidden rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] md:block">
              <div className="space-y-4 p-5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="grid grid-cols-5 gap-4">
                    <div className="h-10 animate-pulse rounded-xl bg-[#D9BFC3]" />
                    <div className="h-8 animate-pulse rounded-full bg-[#F8F3E7]" />
                    <div className="h-8 animate-pulse rounded-xl bg-[#F8F3E7]" />
                    <div className="h-8 animate-pulse rounded-full bg-[#F8F3E7]" />
                    <div className="h-8 animate-pulse rounded-xl bg-[#F8F3E7]" />
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-3 md:hidden">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4"
                >
                  <div className="flex gap-3">
                    <div className="h-10 w-10 animate-pulse rounded-xl bg-[#D9BFC3]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-[#D9BFC3]" />
                      <div className="h-3 w-full animate-pulse rounded bg-[#F8F3E7]" />
                    </div>
                  </div>
                  <div className="mt-4 h-20 animate-pulse rounded-xl bg-[#F8F3E7]" />
                </div>
              ))}
            </div>
          </div>
        ) : filteredSops.length === 0 ? (
          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#D9BFC3] text-[#70012B]">
              <BookOpen size={22} />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-[#25000E]">
              {sops.length === 0
                ? "No SOPs yet"
                : "No matching SOPs"}
            </h3>

            <p className="mt-1 text-xs text-[#5D0124]">
              {sops.length === 0
                ? "Create your first standard operating procedure."
                : "Try changing your search or filters."}
            </p>

            {sops.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#70012B] px-4 py-2.5 text-sm font-medium text-[#F8F3E7] hover:bg-[#5D0124]"
              >
                <Plus size={17} />
                Add SOP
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
                        SOP
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Category
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Process
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Status
                      </th>

                      <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-[#5D0124]">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#D9BFC3]">
                    {filteredSops.map((sop) => (
                      <tr
                        key={sop.id}
                        className="transition hover:bg-[#F8F3E7]/60"
                      >
                        {/* SOP */}
                        <td className="px-5 py-4">
                          <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D9BFC3] text-[#70012B]">
                              <BookOpen size={18} />
                            </div>

                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#25000E]">
                                {sop.title}
                              </p>

                              {sop.description && (
                                <p className="mt-1 max-w-[300px] truncate text-xs text-[#5D0124]">
                                  {sop.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* CATEGORY */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getCategoryClass(
                              sop.category
                            )}`}
                          >
                            {sop.category ||
                              "General"}
                          </span>
                        </td>

                        {/* PROCESS */}
                        <td className="px-5 py-4">
                          <p className="max-w-[300px] truncate text-xs text-[#5D0124]">
                            {getStepPreview(
                              sop.steps
                            )}
                          </p>

                          {sop.steps && (
                            <p className="mt-1 text-[10px] text-[#D9BFC3]">
                              {sop.steps
                                .split("\n")
                                .filter(Boolean)
                                .length}{" "}
                              step
                              {sop.steps
                                .split("\n")
                                .filter(Boolean)
                                .length !== 1
                                ? "s"
                                : ""}
                            </p>
                          )}
                        </td>

                        {/* STATUS */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getStatusClass(
                              sop.status
                            )}`}
                          >
                            {sop.status ||
                              "Active"}
                          </span>
                        </td>

                        {/* ACTIONS */}
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {sop.resourceUrl && (
                              <a
                                href={sop.resourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-lg p-2 text-[#70012B] hover:bg-[#D9BFC3]"
                                aria-label="Open resource"
                              >
                                <ExternalLink
                                  size={16}
                                />
                              </a>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                openEditModal(sop)
                              }
                              className="rounded-lg p-2 text-[#70012B] hover:bg-[#D9BFC3]"
                              aria-label="Edit SOP"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDelete(sop)
                              }
                              className="rounded-lg p-2 text-[#70012B] hover:bg-[#D9BFC3]"
                              aria-label="Delete SOP"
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
              {filteredSops.map((sop) => (
                <div
                  key={sop.id}
                  className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D9BFC3] text-[#70012B]">
                      <BookOpen size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#25000E]">
                            {sop.title}
                          </p>

                          <p className="mt-1 text-xs text-[#5D0124]">
                            {sop.description ||
                              "No description added."}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-medium ${getStatusClass(
                            sop.status
                          )}`}
                        >
                          {sop.status ||
                            "Active"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3 border-t border-[#D9BFC3] pt-3">
                    <div>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-medium ${getCategoryClass(
                          sop.category
                        )}`}
                      >
                        {sop.category ||
                          "General"}
                      </span>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#D9BFC3]">
                        Process
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-[#5D0124]">
                        {getStepPreview(
                          sop.steps
                        )}
                      </p>
                    </div>

                    {sop.steps && (
                      <p className="text-[10px] text-[#D9BFC3]">
                        {sop.steps
                          .split("\n")
                          .filter(Boolean)
                          .length}{" "}
                        step
                        {sop.steps
                          .split("\n")
                          .filter(Boolean)
                          .length !== 1
                          ? "s"
                          : ""}
                      </p>
                    )}

                    {sop.resourceUrl && (
                      <a
                        href={sop.resourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-medium text-[#70012B]"
                      >
                        <ExternalLink
                          size={14}
                        />
                        Open resource
                      </a>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openEditModal(sop)
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D9BFC3] bg-white px-3 py-2.5 text-xs font-medium text-[#70012B] hover:bg-[#F8F3E7]"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(sop)
                      }
                      disabled={deletingId === sop.id}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D9BFC3] bg-[#D9BFC3] px-3 py-2.5 text-xs font-medium text-[#70012B] hover:bg-[#F8F3E7] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === sop.id ? (
                        <RefreshCw size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                      {deletingId === sop.id ? "Deleting..." : "Delete"}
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
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-[#F8F3E7] shadow-2xl sm:max-w-2xl sm:rounded-2xl">

            {/* HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#D9BFC3] bg-[#F8F3E7] px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-[#25000E]">
                  {editingSop
                    ? "Edit SOP"
                    : "Add SOP"}
                </h2>

                <p className="mt-0.5 text-xs text-[#5D0124]">
                  {editingSop
                    ? "Update this standard operating procedure."
                    : "Create a process your team can follow consistently."}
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
                <div className="flex items-start gap-3 rounded-xl border border-[#D9BFC3] bg-[#5D0124] p-3 text-[#F8F3E7]">
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  <p className="text-xs leading-relaxed">{formError}</p>
                </div>
              )}

              {/* TITLE */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  SOP Title *
                </label>

                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Client Onboarding Process"
                  required
                  className="
                    w-full rounded-xl
                    border border-[#D9BFC3]
                    bg-white px-3.5 py-2.5
                    text-sm text-[#25000E]
                    outline-none
                    placeholder:text-[#5D0124]
                    focus:border-[#70012B]
                    focus:ring-2
                    focus:ring-[#70012B]/10
                  "
                />
              </div>

              {/* CATEGORY + STATUS */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Category
                  </label>

                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className="
                      w-full rounded-xl
                      border border-[#D9BFC3]
                      bg-white px-3.5 py-2.5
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
                    Status
                  </label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="
                      w-full rounded-xl
                      border border-[#D9BFC3]
                      bg-white px-3.5 py-2.5
                      text-sm text-[#25000E]
                      outline-none
                      focus:border-[#70012B]
                      focus:ring-2
                      focus:ring-[#70012B]/10
                    "
                  >
                    {statuses.map((status) => (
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

              {/* DESCRIPTION */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Description
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Briefly explain what this SOP is for..."
                  rows={3}
                  className="
                    w-full resize-none rounded-xl
                    border border-[#D9BFC3]
                    bg-white px-3.5 py-2.5
                    text-sm text-[#25000E]
                    outline-none
                    placeholder:text-[#5D0124]
                    focus:border-[#70012B]
                    focus:ring-2
                    focus:ring-[#70012B]/10
                  "
                />
              </div>

              {/* STEPS */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Steps
                </label>

                <textarea
                  name="steps"
                  value={form.steps}
                  onChange={handleChange}
                  placeholder={`1. Receive client brief
2. Review requirements
3. Create task
4. Assign team member
5. Send for review`}
                  rows={8}
                  className="
                    w-full resize-none rounded-xl
                    border border-[#D9BFC3]
                    bg-white px-3.5 py-2.5
                    text-sm leading-relaxed
                    text-[#25000E]
                    outline-none
                    placeholder:text-[#5D0124]
                    focus:border-[#70012B]
                    focus:ring-2
                    focus:ring-[#70012B]/10
                  "
                />

                <p className="mt-1.5 text-[11px] text-[#D9BFC3]">
                  Put each step on a new line.
                </p>
              </div>

              {/* RESOURCE URL */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Resource / Reference Link
                </label>

                <input
                  type="url"
                  name="resourceUrl"
                  value={form.resourceUrl}
                  onChange={handleChange}
                  placeholder="https://..."
                  className="
                    w-full rounded-xl
                    border border-[#D9BFC3]
                    bg-white px-3.5 py-2.5
                    text-sm text-[#25000E]
                    outline-none
                    placeholder:text-[#5D0124]
                    focus:border-[#70012B]
                    focus:ring-2
                    focus:ring-[#70012B]/10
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
                    rounded-xl
                    border border-[#D9BFC3]
                    bg-white px-4 py-2.5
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
                    <span className="inline-flex items-center gap-2">
                      <RefreshCw size={15} className="animate-spin" />
                      Saving...
                    </span>
                  ) : editingSop ? (
                    "Save Changes"
                  ) : (
                    "Add SOP"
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

export default SOPs;