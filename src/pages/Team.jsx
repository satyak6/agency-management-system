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
  Users,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Mail,
  Phone,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  UserCog,
} from "lucide-react";

import { db } from "../firebase/config";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  role: "Designer",
  status: "Active",
  workload: "Medium",
  notes: "",
};

const roles = [
  "Designer",
  "Video Editor",
  "Content Writer",
  "Social Media Manager",
  "Account Manager",
  "Developer",
  "Other",
];

const statuses = [
  "Active",
  "Inactive",
];

const workloads = [
  "Low",
  "Medium",
  "High",
];

function Team() {
  const [team, setTeam] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingMember, setEditingMember] =
    useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] =
    useState("All");
  const [statusFilter, setStatusFilter] =
    useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  /* --------------------------------
     LOAD TEAM
  -------------------------------- */

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "team"),
      (snapshot) => {
        const data = snapshot.docs.map((member) => ({
          id: member.id,
          ...member.data(),
        }));

        setTeam(data);
        setError("");
        setLoading(false);
      },
      (error) => {
        console.error("Error loading team:", error);
        setError("Unable to load the team right now. Please try again.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  /* --------------------------------
     SUMMARY
  -------------------------------- */

  const activeMembers = useMemo(() => {
    return team.filter(
      (member) =>
        member.status === "Active" ||
        !member.status
    ).length;
  }, [team]);

  const inactiveMembers = useMemo(() => {
    return team.filter(
      (member) => member.status === "Inactive"
    ).length;
  }, [team]);

  const highWorkload = useMemo(() => {
    return team.filter(
      (member) =>
        member.status !== "Inactive" &&
        member.workload === "High"
    ).length;
  }, [team]);

  const designers = useMemo(() => {
    return team.filter(
      (member) =>
        member.status !== "Inactive" &&
        member.role === "Designer"
    ).length;
  }, [team]);

  /* --------------------------------
     FILTER
  -------------------------------- */

  const filteredTeam = useMemo(() => {
    const query = search.toLowerCase().trim();

    return team
      .filter((member) => {
        const matchesSearch =
          !query ||
          member.name
            ?.toLowerCase()
            .includes(query) ||
          member.email
            ?.toLowerCase()
            .includes(query) ||
          member.role
            ?.toLowerCase()
            .includes(query) ||
          member.phone
            ?.toLowerCase()
            .includes(query);

        const matchesRole =
          roleFilter === "All" ||
          member.role === roleFilter;

        const matchesStatus =
          statusFilter === "All" ||
          member.status === statusFilter;

        return (
          matchesSearch &&
          matchesRole &&
          matchesStatus
        );
      })
      .sort((a, b) =>
        (a.name || "").localeCompare(
          b.name || ""
        )
      );
  }, [
    team,
    search,
    roleFilter,
    statusFilter,
  ]);

  /* --------------------------------
     HELPERS
  -------------------------------- */

  const getInitials = (name) => {
    if (!name) return "U";

    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  };

  const getRoleClass = (role) => {
    switch (role) {
      case "Designer":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";

      case "Video Editor":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";

      case "Content Writer":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";

      case "Social Media Manager":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";

      case "Account Manager":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";

      case "Developer":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";

      default:
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";
    }
  };

  const getWorkloadClass = (workload) => {
    switch (workload) {
      case "High":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";

      case "Medium":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";

      default:
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";
    }
  };

  const getStatusClass = (status) => {
    if (status === "Inactive") {
      return "border-[#D9BFC3] bg-[#D9BFC3] text-[#5D0124]";
    }

    return "border-[#D9BFC3] bg-[#D9BFC3] text-[#70012B]";
  };

  /* --------------------------------
     MODAL
  -------------------------------- */

  const openAddModal = () => {
    setEditingMember(null);
    setForm(initialForm);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (member) => {
    setEditingMember(member);

    setForm({
      name: member.name || "",
      email: member.email || "",
      phone: member.phone || "",
      role: member.role || "Designer",
      status: member.status || "Active",
      workload: member.workload || "Medium",
      notes: member.notes || "",
    });

    setFormError("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setEditingMember(null);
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

  /* --------------------------------
     ADD / EDIT
  -------------------------------- */

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.name.trim()) {
      setFormError("Please enter a team member name.");
      return;
    }

    try {
      setSaving(true);

      const memberData = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: form.role,
        status: form.status,
        workload: form.workload,
        notes: form.notes.trim(),
      };

      if (editingMember) {
        await updateDoc(
          doc(db, "team", editingMember.id),
          {
            ...memberData,
            updatedAt: serverTimestamp(),
          }
        );
      } else {
        await addDoc(collection(db, "team"), {
          ...memberData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      closeModal();
    } catch (error) {
      console.error("Error saving team member:", error);
      setFormError("Something went wrong while saving the team member. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  /* --------------------------------
     DELETE
  -------------------------------- */

  const handleDelete = async (member) => {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${member.name} from the team?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(member.id);
      await deleteDoc(
        doc(db, "team", member.id)
      );
    } catch (error) {
      console.error("Error deleting team member:", error);
      setError("Something went wrong while deleting the team member. Please try again.");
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
    highlighted = false,
  }) => (
    <div
      className={`rounded-2xl border p-5 shadow-sm ${
        highlighted
          ? "border-[#6B1F2B] bg-[#6B1F2B] text-[#F8F3E7]"
          : "border-[#E7DCD5] bg-[#FCFAF5]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-sm ${
              highlighted
                ? "text-[#EBD8DB]"
                : "text-[#80666B]"
            }`}
          >
            {title}
          </p>

          <p
            className={`mt-2 text-2xl font-bold sm:text-3xl ${
              highlighted
                ? "text-[#F8F3E7]"
                : "text-[#2D1B1F]"
            }`}
          >
            {value}
          </p>

          <p
            className={`mt-1 text-xs ${
              highlighted
                ? "text-[#D9BFC3]"
                : "text-[#9A8186]"
            }`}
          >
            {subtitle}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            highlighted
              ? "bg-[#7B2B38] text-[#F8F3E7]"
              : "bg-[#F1E1E3] text-[#6B1F2B]"
          }`}
        >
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
            Team
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            Manage your team members, roles and workload.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="
            flex w-full items-center justify-center gap-2
            rounded-xl bg-[#6B1F2B]
            px-4 py-2.5
            text-sm font-medium text-[#F8F3E7]
            shadow-sm transition
            hover:bg-[#4A1420]
            active:scale-[0.99]
            sm:w-auto
          "
        >
          <Plus size={18} />
          Add Member
        </button>
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Team"
          value={activeMembers}
          subtitle="Currently working"
          icon={Users}
          highlighted
        />

        <StatCard
          title="High Workload"
          value={highWorkload}
          subtitle="Members needing attention"
          icon={Clock3}
        />

        <StatCard
          title="Designers"
          value={designers}
          subtitle="Active designers"
          icon={UserCog}
        />

        <StatCard
          title="Inactive"
          value={inactiveMembers}
          subtitle="Currently inactive"
          icon={CheckCircle2}
        />
      </div>

      {/* SEARCH + FILTER */}
      <div className="mt-6 rounded-2xl border border-[#E7DCD5] bg-[#FCFAF5] p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9A8186]"
            />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search team members..."
              className="
                w-full rounded-xl
                border border-[#DED1C9]
                bg-white
                py-2.5 pl-10 pr-4
                text-sm text-[#2D1B1F]
                outline-none
                placeholder:text-[#A89196]
                focus:border-[#8B4652]
                focus:ring-2
                focus:ring-[#6B1F2B]/10
              "
            />
          </div>

          <select
            value={roleFilter}
            onChange={(event) =>
              setRoleFilter(event.target.value)
            }
            className="
              rounded-xl
              border border-[#DED1C9]
              bg-white
              px-4 py-2.5
              text-sm text-[#2D1B1F]
              outline-none
              focus:border-[#8B4652]
              focus:ring-2
              focus:ring-[#6B1F2B]/10
            "
          >
            <option value="All">
              All Roles
            </option>

            {roles.map((role) => (
              <option key={role} value={role}>
                {role}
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
              border border-[#DED1C9]
              bg-white
              px-4 py-2.5
              text-sm text-[#2D1B1F]
              outline-none
              focus:border-[#8B4652]
              focus:ring-2
              focus:ring-[#6B1F2B]/10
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

      {error && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => window.location.reload()} className="shrink-0 rounded-lg border border-[#D9BFC3] bg-white px-3 py-1.5 text-xs font-medium text-[#70012B] hover:bg-[#D9BFC3]">Refresh</button>
        </div>
      )}

      {/* TEAM LIST */}
      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            <div className="hidden overflow-hidden rounded-2xl border border-[#E7DCD5] bg-[#FCFAF5] p-5 md:block">
              <div className="animate-pulse space-y-4">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="h-12 rounded-xl bg-[#F1E1E3]" />
                ))}
              </div>
            </div>
            <div className="md:hidden">
              {[1, 2, 3].map((card) => (
                <div key={card} className="mb-3 h-40 animate-pulse rounded-2xl border border-[#E7DCD5] bg-[#FCFAF5]" />
              ))}
            </div>
          </div>
        ) : filteredTeam.length === 0 ? (
          <div className="rounded-2xl border border-[#E7DCD5] bg-[#FCFAF5] p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F1E1E3] text-[#6B1F2B]">
              <Users size={22} />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-[#2D1B1F]">
              {team.length === 0
                ? "No team members yet"
                : "No matching team members"}
            </h3>

            <p className="mt-1 text-xs text-[#80666B]">
              {team.length === 0
                ? "Add your first team member to get started."
                : "Try changing your search or filters."}
            </p>

            {team.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#6B1F2B] px-4 py-2.5 text-sm font-medium text-[#F8F3E7] hover:bg-[#4A1420]"
              >
                <Plus size={17} />
                Add Member
              </button>
            )}
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden overflow-hidden rounded-2xl border border-[#E7DCD5] bg-[#FCFAF5] shadow-sm md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left">
                  <thead className="border-b border-[#E7DCD5] bg-[#F8F3E7]">
                    <tr>
                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#80666B]">
                        Member
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#80666B]">
                        Role
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#80666B]">
                        Contact
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#80666B]">
                        Status
                      </th>

                      <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-[#80666B]">
                        Workload
                      </th>

                      <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-[#80666B]">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#E7DCD5]">
                    {filteredTeam.map((member) => (
                      <tr
                        key={member.id}
                        className="transition hover:bg-[#F8F3E7]/60"
                      >
                        {/* MEMBER */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1E1E3] text-sm font-bold text-[#6B1F2B]">
                              {getInitials(
                                member.name
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#2D1B1F]">
                                {member.name}
                              </p>

                              {member.notes && (
                                <p className="mt-0.5 max-w-[220px] truncate text-xs text-[#9A8186]">
                                  {member.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* ROLE */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getRoleClass(
                              member.role
                            )}`}
                          >
                            {member.role ||
                              "Other"}
                          </span>
                        </td>

                        {/* CONTACT */}
                        <td className="px-5 py-4">
                          <div className="space-y-1">
                            {member.email && (
                              <div className="flex items-center gap-2 text-xs text-[#80666B]">
                                <Mail size={13} />
                                <span className="max-w-[200px] truncate">
                                  {member.email}
                                </span>
                              </div>
                            )}

                            {member.phone && (
                              <div className="flex items-center gap-2 text-xs text-[#80666B]">
                                <Phone size={13} />
                                <span>
                                  {member.phone}
                                </span>
                              </div>
                            )}

                            {!member.email &&
                              !member.phone && (
                                <span className="text-xs text-[#9A8186]">
                                  No contact details
                                </span>
                              )}
                          </div>
                        </td>

                        {/* STATUS */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getStatusClass(
                              member.status
                            )}`}
                          >
                            {member.status ||
                              "Active"}
                          </span>
                        </td>

                        {/* WORKLOAD */}
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium ${getWorkloadClass(
                              member.workload
                            )}`}
                          >
                            {member.workload ||
                              "Medium"}
                          </span>
                        </td>

                        {/* ACTIONS */}
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                openEditModal(
                                  member
                                )
                              }
                              className="rounded-lg p-2 text-[#6B1F2B] hover:bg-[#F1E1E3]"
                              aria-label="Edit team member"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDelete(
                                  member
                                )
                              }
                              className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                              aria-label="Delete team member"
                            >
                              {deletingId === member.id ? "…" : <Trash2 size={16} />}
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
              {filteredTeam.map((member) => (
                <div
                  key={member.id}
                  className="rounded-2xl border border-[#E7DCD5] bg-[#FCFAF5] p-4 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F1E1E3] text-sm font-bold text-[#6B1F2B]">
                      {getInitials(member.name)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#2D1B1F]">
                            {member.name}
                          </p>

                          <p className="mt-0.5 truncate text-xs text-[#80666B]">
                            {member.role ||
                              "Other"}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-medium ${getStatusClass(
                            member.status
                          )}`}
                        >
                          {member.status ||
                            "Active"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-[#E7DCD5] pt-3">
                    <div>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-medium ${getRoleClass(
                          member.role
                        )}`}
                      >
                        {member.role ||
                          "Other"}
                      </span>

                      <span
                        className={`ml-2 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-medium ${getWorkloadClass(
                          member.workload
                        )}`}
                      >
                        {member.workload ||
                          "Medium"}{" "}
                        workload
                      </span>
                    </div>

                    {member.email && (
                      <div className="flex items-center gap-2 text-xs text-[#80666B]">
                        <Mail size={14} />

                        <span className="truncate">
                          {member.email}
                        </span>
                      </div>
                    )}

                    {member.phone && (
                      <div className="flex items-center gap-2 text-xs text-[#80666B]">
                        <Phone size={14} />

                        <span>
                          {member.phone}
                        </span>
                      </div>
                    )}

                    {member.notes && (
                      <div className="flex items-start gap-2 text-xs text-[#80666B]">
                        <BriefcaseBusiness
                          size={14}
                          className="mt-0.5 shrink-0"
                        />

                        <span>
                          {member.notes}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openEditModal(member)
                      }
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#DED1C9] bg-white px-3 py-2.5 text-xs font-medium text-[#6B1F2B] hover:bg-[#F8F3E7]"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(member)
                      }
                      disabled={deletingId === member.id}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D9BFC3] bg-[#D9BFC3] px-3 py-2.5 text-xs font-medium text-[#70012B] hover:bg-[#D9BFC3] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === member.id ? "Deleting..." : <><Trash2 size={14} /> Delete</>}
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
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#2D1B1F]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-[#FCFAF5] shadow-2xl sm:max-w-lg sm:rounded-2xl">

            {/* HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E7DCD5] bg-[#FCFAF5] px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold text-[#2D1B1F]">
                  {editingMember
                    ? "Edit Team Member"
                    : "Add Team Member"}
                </h2>

                <p className="mt-0.5 text-xs text-[#80666B]">
                  {editingMember
                    ? "Update team member details."
                    : "Add someone to your agency team."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-[#80666B] hover:bg-[#F1E1E3] hover:text-[#6B1F2B]"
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
                <label className="mb-1.5 block text-xs font-medium text-[#2D1B1F]">
                  Name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Rahul Sharma"
                  required
                  className="
                    w-full rounded-xl
                    border border-[#DED1C9]
                    bg-white px-3.5 py-2.5
                    text-sm text-[#2D1B1F]
                    outline-none
                    placeholder:text-[#A89196]
                    focus:border-[#8B4652]
                    focus:ring-2
                    focus:ring-[#6B1F2B]/10
                  "
                />
              </div>

              {/* EMAIL + PHONE */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#2D1B1F]">
                    Email
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="name@email.com"
                    className="
                      w-full rounded-xl
                      border border-[#DED1C9]
                      bg-white px-3.5 py-2.5
                      text-sm text-[#2D1B1F]
                      outline-none
                      placeholder:text-[#A89196]
                      focus:border-[#8B4652]
                      focus:ring-2
                      focus:ring-[#6B1F2B]/10
                    "
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#2D1B1F]">
                    Phone
                  </label>

                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91..."
                    className="
                      w-full rounded-xl
                      border border-[#DED1C9]
                      bg-white px-3.5 py-2.5
                      text-sm text-[#2D1B1F]
                      outline-none
                      placeholder:text-[#A89196]
                      focus:border-[#8B4652]
                      focus:ring-2
                      focus:ring-[#6B1F2B]/10
                    "
                  />
                </div>
              </div>

              {/* ROLE + STATUS */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#2D1B1F]">
                    Role
                  </label>

                  <select
                    name="role"
                    value={form.role}
                    onChange={handleChange}
                    className="
                      w-full rounded-xl
                      border border-[#DED1C9]
                      bg-white px-3.5 py-2.5
                      text-sm text-[#2D1B1F]
                      outline-none
                      focus:border-[#8B4652]
                      focus:ring-2
                      focus:ring-[#6B1F2B]/10
                    "
                  >
                    {roles.map((role) => (
                      <option
                        key={role}
                        value={role}
                      >
                        {role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#2D1B1F]">
                    Status
                  </label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="
                      w-full rounded-xl
                      border border-[#DED1C9]
                      bg-white px-3.5 py-2.5
                      text-sm text-[#2D1B1F]
                      outline-none
                      focus:border-[#8B4652]
                      focus:ring-2
                      focus:ring-[#6B1F2B]/10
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

              {/* WORKLOAD */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#2D1B1F]">
                  Workload
                </label>

                <select
                  name="workload"
                  value={form.workload}
                  onChange={handleChange}
                  className="
                    w-full rounded-xl
                    border border-[#DED1C9]
                    bg-white px-3.5 py-2.5
                    text-sm text-[#2D1B1F]
                    outline-none
                    focus:border-[#8B4652]
                    focus:ring-2
                    focus:ring-[#6B1F2B]/10
                  "
                >
                  {workloads.map((workload) => (
                    <option
                      key={workload}
                      value={workload}
                    >
                      {workload}
                    </option>
                  ))}
                </select>
              </div>

              {/* NOTES */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#2D1B1F]">
                  Notes
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add role or workload notes..."
                  rows={4}
                  className="
                    w-full resize-none rounded-xl
                    border border-[#DED1C9]
                    bg-white px-3.5 py-2.5
                    text-sm text-[#2D1B1F]
                    outline-none
                    placeholder:text-[#A89196]
                    focus:border-[#8B4652]
                    focus:ring-2
                    focus:ring-[#6B1F2B]/10
                  "
                />
              </div>

              {formError && (
                <p className="rounded-xl border border-[#D9BFC3] bg-[#D9BFC3] px-3 py-2.5 text-xs text-[#70012B]">
                  {formError}
                </p>
              )}

              {/* ACTIONS */}
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="
                    rounded-xl
                    border border-[#DED1C9]
                    bg-white px-4 py-2.5
                    text-sm font-medium
                    text-[#6B1F2B]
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
                    bg-[#6B1F2B]
                    px-5 py-2.5
                    text-sm font-medium
                    text-[#F8F3E7]
                    hover:bg-[#4A1420]
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                >
                  {saving
                    ? "Saving..."
                    : editingMember
                    ? "Save Changes"
                    : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Team;