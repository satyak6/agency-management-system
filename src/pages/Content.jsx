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
  Video,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  UserRound,
  ChevronRight,
} from "lucide-react";

import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";

const stages = [
  "Idea",
  "Scripting",
  "Filming",
  "Editing",
  "Review",
  "Published",
];

const priorities = ["Low", "Medium", "High"];

const contentTypes = [
  "Reel",
  "Post",
  "Carousel",
  "Story",
  "Video",
  "Other",
];

const initialForm = {
  title: "",
  clientId: "",
  clientName: "",
  type: "Reel",
  assignedTo: "",
  deadline: "",
  priority: "Medium",
  status: "Idea",
  notes: "",
};

function Content() {
  const { role } = useAuth();
  const isAdmin = role === "ADMIN";
  const isEditor = role === "EDITOR";

  const [content, setContent] = useState([]);
  const [clients, setClients] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [editorialProgress, setEditorialProgress] = useState({});
  const [progressSaving, setProgressSaving] = useState({});

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const [form, setForm] = useState(initialForm);
  const [editingContent, setEditingContent] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // --------------------------------------------------
  // LOAD CONTENT
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "content"),
      (snapshot) => {
        const data = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setContent(data);
        setLoadError("");
        setLoading(false);
      },
      (error) => {
        console.error("Error loading content:", error);
        setLoadError("Unable to load the editorial pipeline.");
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // LOAD EDITORIAL PROGRESS
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "editorialProgress"),
      (snapshot) => {
        const progress = {};

        snapshot.docs.forEach((item) => {
          const data = item.data();

          progress[item.id] = {
            workDone: data.workDone === true,
          };
        });

        setEditorialProgress(progress);
      },
      (error) => {
        console.error("Error loading editorial progress:", error);
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // LOAD TASKS (ADMIN ONLY)
  // --------------------------------------------------

  useEffect(() => {
    if (!isAdmin) {
      setTasks([]);
      return;
    }

    const unsubscribe = onSnapshot(
      collection(db, "tasks"),
      (snapshot) => {
        const data = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setTasks(data);
      },
      (error) => {
        console.error("Error loading tasks:", error);
      }
    );

    return unsubscribe;
  }, [isAdmin]);

  // --------------------------------------------------
  // LOAD CLIENTS
  // --------------------------------------------------

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "clients"),
      (snapshot) => {
        const data = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setClients(data);
      },
      (error) => {
        console.error("Error loading clients:", error);
      }
    );

    return unsubscribe;
  }, []);

  // --------------------------------------------------
  // FILTER
  // --------------------------------------------------

  const filteredContent = useMemo(() => {
    const query = search.trim().toLowerCase();

    return content.filter((item) => {
      // Editors only see actual editing work.
      if (isEditor && item.status !== "Editing") {
        return false;
      }

      const matchesSearch =
        !query ||
        item.title?.toLowerCase().includes(query) ||
        item.clientName?.toLowerCase().includes(query) ||
        item.type?.toLowerCase().includes(query);

      const matchesPriority =
        !isAdmin ||
        priorityFilter === "All" ||
        item.priority === priorityFilter;

      return matchesSearch && matchesPriority;
    });
  }, [content, search, priorityFilter, isAdmin, isEditor]);

  // --------------------------------------------------
  // COUNTS
  // --------------------------------------------------

  const productionCount = content.filter(
    (item) =>
      item.status !== "Published" &&
      item.status !== "Idea"
  ).length;

  const reviewCount = content.filter(
    (item) => item.status === "Review"
  ).length;

  const publishedCount = content.filter(
    (item) => item.status === "Published"
  ).length;

  const highPriorityCount = content.filter(
    (item) => item.priority === "High"
  ).length;

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  const formatDate = (date) => {
    if (!date) return "No deadline";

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

  const isOverdue = (date, status) => {
    if (!date || status === "Published") return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(date);
    deadline.setHours(0, 0, 0, 0);

    return deadline < today;
  };

  // --------------------------------------------------
  // ADMIN MODAL
  // --------------------------------------------------

  const openAddModal = (stage = "Idea") => {
    if (!isAdmin) return;

    setEditingContent(null);
    setForm({
      ...initialForm,
      status: stage,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    if (!isAdmin) return;

    setEditingContent(item);

    setForm({
      title: item.title || "",
      clientId: item.clientId || "",
      clientName: item.clientName || "",
      type: item.type || "Reel",
      assignedTo: item.assignedTo || "",
      deadline: item.deadline || "",
      priority: item.priority || "Medium",
      status: item.status || "Idea",
      notes: item.notes || "",
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setEditingContent(null);
    setForm(initialForm);
  };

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

  // --------------------------------------------------
  // EDITOR WORK DONE
  // --------------------------------------------------

  const toggleWorkDone = async (contentId) => {
    if (!isEditor) return;

    const currentValue =
      editorialProgress[contentId]?.workDone === true;

    try {
      setProgressSaving((previous) => ({
        ...previous,
        [contentId]: true,
      }));

      await setDoc(
        doc(db, "editorialProgress", contentId),
        {
          contentId,
          workDone: !currentValue,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {
      console.error("Error updating work status:", error);
      alert("Unable to update the work status. Please try again.");
    } finally {
      setProgressSaving((previous) => ({
        ...previous,
        [contentId]: false,
      }));
    }
  };

  // --------------------------------------------------
  // ADMIN CRUD
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!isAdmin) return;

    if (!form.title.trim()) {
      alert("Please enter a content title.");
      return;
    }

    try {
      setSaving(true);

      const contentData = {
        title: form.title.trim(),
        clientId: form.clientId,
        clientName: form.clientName,
        type: form.type,
        assignedTo: form.assignedTo.trim(),
        deadline: form.deadline,
        priority: form.priority,
        status: form.status,
        notes: form.notes.trim(),
      };

      if (editingContent) {
        await updateDoc(
          doc(db, "content", editingContent.id),
          {
            ...contentData,
            updatedAt: serverTimestamp(),
          }
        );
      } else {
        await addDoc(collection(db, "content"), {
          ...contentData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      closeModal();
    } catch (error) {
      console.error("Error saving content:", error);
      alert("Something went wrong while saving the content.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.title}"?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "content", item.id));
    } catch (error) {
      console.error("Error deleting content:", error);
      alert("Something went wrong while deleting the content.");
    }
  };

  const moveToStage = async (item, newStage) => {
    if (!isAdmin || item.status === newStage) return;

    try {
      await updateDoc(doc(db, "content", item.id), {
        status: newStage,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error moving content:", error);
      alert("Unable to move the content.");
    }
  };

  // --------------------------------------------------
  // CARD
  // --------------------------------------------------

  const getLinkedTaskCount = (contentId) => {
    if (!isAdmin) return 0;

    return tasks.filter(
      (task) => task.contentId === contentId
    ).length;
  };

  const ContentCard = ({ item }) => {
    const currentStageIndex = stages.indexOf(item.status);

    const previousStage =
      currentStageIndex > 0
        ? stages[currentStageIndex - 1]
        : null;

    const nextStage =
      currentStageIndex >= 0 &&
      currentStageIndex < stages.length - 1
        ? stages[currentStageIndex + 1]
        : null;

    // EDITOR VIEW:
    // Only the information needed for editorial work.
    if (isEditor) {
      return (
        <div className="rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] p-4 shadow-sm">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5D0124]">
            Work
          </p>

          <h3 className="mt-1 text-sm font-semibold leading-5 text-[#25000E]">
            {item.title || "Untitled work"}
          </h3>

          <div className="mt-4 space-y-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
                Client
              </p>
              <p className="mt-1 text-xs font-medium text-[#25000E]">
                {item.clientName || "—"}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
                Type
              </p>
              <p className="mt-1 text-xs font-medium text-[#25000E]">
                {item.type || "—"}
              </p>
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
                <CalendarDays size={12} />
                Deadline
              </p>

              <p
                className={`mt-1 text-xs font-medium ${
                  isOverdue(item.deadline, item.status)
                    ? "text-[#70012B]"
                    : "text-[#25000E]"
                }`}
              >
                {item.deadline
                  ? `${
                      isOverdue(item.deadline, item.status)
                        ? "Overdue · "
                        : ""
                    }${formatDate(item.deadline)}`
                  : "—"}
              </p>
            </div>
          </div>

          <label className="mt-4 flex cursor-pointer items-center justify-between rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] px-3 py-3">
            <div>
              <p className="text-xs font-semibold text-[#25000E]">
                Work Done
              </p>
              <p className="mt-0.5 text-[10px] text-[#5D0124]">
                Mark this editing work as completed.
              </p>
            </div>

            <input
              type="checkbox"
              checked={
                editorialProgress[item.id]?.workDone === true
              }
              onChange={() => toggleWorkDone(item.id)}
              disabled={progressSaving[item.id]}
              className="h-5 w-5 cursor-pointer accent-[#70012B] disabled:cursor-not-allowed"
            />
          </label>
        </div>
      );
    }

    // ADMIN VIEW:
    // Full management controls.
    return (
      <div className="rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5D0124]">
              Work
            </p>

            <h3 className="mt-1 truncate text-sm font-semibold text-[#25000E]">
              {item.title || "Untitled content"}
            </h3>

            {item.clientName && (
              <p className="mt-1 truncate text-xs text-[#5D0124]">
                {item.clientName}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => openEditModal(item)}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D9BFC3] bg-[#F8F3E7] px-2.5 py-1.5 text-xs font-semibold text-[#70012B] hover:bg-[#D9BFC3]"
          >
            <Pencil size={14} />
            Edit
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
              Type
            </p>
            <p className="mt-1 text-xs font-medium text-[#25000E]">
              {item.type || "—"}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
              Assigned To
            </p>
            <p className="mt-1 truncate text-xs font-medium text-[#25000E]">
              {item.assignedTo || "—"}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
              Deadline
            </p>
            <p
              className={`mt-1 text-xs font-medium ${
                isOverdue(item.deadline, item.status)
                  ? "text-[#70012B]"
                  : "text-[#25000E]"
              }`}
            >
              {item.deadline
                ? `${
                    isOverdue(item.deadline, item.status)
                      ? "Overdue · "
                      : ""
                  }${formatDate(item.deadline)}`
                : "—"}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
              Stage
            </p>
            <span className="mt-1 inline-flex rounded-full border border-[#D9BFC3] bg-[#F8F3E7] px-2.5 py-1 text-[10px] font-semibold text-[#70012B]">
              {item.status || "Idea"}
            </span>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
              Tasks
            </p>
            <p className="mt-1 text-xs font-medium text-[#25000E]">
              {getLinkedTaskCount(item.id)}
              {getLinkedTaskCount(item.id) === 1 ? " task" : " tasks"}
            </p>
          </div>
        </div>

        {item.notes && (
          <p className="mt-4 rounded-lg bg-[#F8F3E7] p-3 text-xs leading-5 text-[#5D0124]">
            {item.notes}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-[#D9BFC3] pt-3">
          <div className="flex gap-1.5">
            {previousStage && (
              <button
                type="button"
                onClick={() => moveToStage(item, previousStage)}
                className="rounded-lg border border-[#D9BFC3] bg-[#F8F3E7] px-2.5 py-1.5 text-xs font-medium text-[#5D0124] hover:bg-[#D9BFC3]"
              >
                ←
              </button>
            )}

            {nextStage && (
              <button
                type="button"
                onClick={() => moveToStage(item, nextStage)}
                className="flex items-center gap-1 rounded-lg bg-[#70012B] px-2.5 py-1.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#5D0124]"
              >
                Next
                <ChevronRight size={13} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleDelete(item)}
            className="rounded-lg p-1.5 text-[#70012B] hover:bg-[#F8F3E7]"
            aria-label="Delete content"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    );
  };

  // --------------------------------------------------
  // COLUMN
  // --------------------------------------------------

  const StageColumn = ({ stage }) => {
    const stageItems = filteredContent.filter(
      (item) => item.status === stage
    );

    return (
      <div
        className={`flex ${
          isEditor
            ? "w-full min-w-0"
            : "w-[285px] shrink-0 sm:w-[310px]"
        } flex-col rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-3`}
      >
        <div className="mb-3 flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2">
            <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#70012B]" />

            <h2 className="truncate text-sm font-semibold text-[#25000E]">
              {stage}
            </h2>
          </div>

          <span className="shrink-0 rounded-full bg-[#FFFFFF] px-2 py-1 text-[10px] font-semibold text-[#5D0124]">
            {stageItems.length}
          </span>
        </div>

        <div className="min-h-[170px] space-y-3">
          {stageItems.length === 0 ? (
            <div className="flex min-h-[150px] items-center justify-center rounded-xl border border-dashed border-[#D9BFC3] bg-[#FFFFFF] p-5 text-center">
              <div>
                <Video
                  size={20}
                  className="mx-auto text-[#5D0124]"
                />

                <p className="mt-2 text-[11px] text-[#5D0124]">
                  No editing work assigned
                </p>
              </div>
            </div>
          ) : (
            stageItems.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
              />
            ))
          )}
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => openAddModal(stage)}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D9BFC3] px-3 py-2 text-xs font-medium text-[#5D0124] hover:border-[#70012B] hover:bg-[#FFFFFF] hover:text-[#70012B]"
          >
            <Plus size={14} />
            Add Content
          </button>
        )}
      </div>
    );
  };

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <div className="w-full">
      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#D9BFC3]">
            {isEditor ? "Editing Work" : "Content Management"}
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Content
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            {isEditor
              ? "Your editing work, with the client, type and deadline."
              : "Manage content from idea to publication."}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => openAddModal()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#70012B] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#5D0124] sm:w-auto"
          >
            <Plus size={18} />
            Add Content
          </button>
        )}
      </div>

      {/* EDITOR SUMMARY */}
      {isEditor && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm font-medium text-[#5D0124]">
              Editing Work
            </p>

            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {content.filter((item) => item.status === "Editing").length}
            </p>

            <p className="mt-1 text-xs text-[#5D0124]">
              Total work assigned for editing
            </p>
          </div>

          {/* Work status + admin-set priority */}
          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm font-medium text-[#5D0124]">
              Work Status
            </p>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
                  Completed
                </p>

                <p className="mt-1 text-2xl font-bold text-[#25000E]">
                  {
                    content.filter(
                      (item) =>
                        item.status === "Editing" &&
                        editorialProgress[item.id]?.workDone === true
                    ).length
                  }
                </p>
              </div>

              <div className="rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
                  Left
                </p>

                <p className="mt-1 text-2xl font-bold text-[#25000E]">
                  {
                    content.filter(
                      (item) =>
                        item.status === "Editing" &&
                        editorialProgress[item.id]?.workDone !== true
                    ).length
                  }
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5D0124]">
                Priority
              </p>

              <div className="mt-1 flex flex-wrap gap-1.5">
                {["High", "Medium", "Low"].map((priority) => {
                  const count = content.filter(
                    (item) =>
                      item.status === "Editing" &&
                      (item.priority || "Medium") === priority
                  ).length;

                  if (count === 0) return null;

                  return (
                    <span
                      key={priority}
                      className="rounded-full border border-[#D9BFC3] bg-[#F8F3E7] px-2.5 py-1 text-[10px] font-semibold text-[#70012B]"
                    >
                      {priority}: {count}
                    </span>
                  );
                })}

                {content.filter(
                  (item) =>
                    item.status === "Editing" &&
                    !item.priority
                ).length === 0 &&
                  content.filter(
                    (item) => item.status === "Editing"
                  ).length === 0 && (
                    <span className="text-xs text-[#5D0124]">
                      No editing work yet
                    </span>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN SUMMARY */}
      {isAdmin && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#70012B] bg-[#70012B] p-5 text-[#FFFFFF]">
            <p className="text-sm text-[#D9BFC3]">
              Total Content
            </p>
            <p className="mt-2 text-3xl font-bold">
              {content.length}
            </p>
            <p className="mt-1 text-xs text-[#D9BFC3]">
              Across all stages
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm text-[#5D0124]">
              In Production
            </p>
            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {productionCount}
            </p>
            <p className="mt-1 text-xs text-[#5D0124]">
              Currently being worked on
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm text-[#5D0124]">
              In Review
            </p>
            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {reviewCount}
            </p>
            <p className="mt-1 text-xs text-[#5D0124]">
              Waiting for approval
            </p>
          </div>

          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5">
            <p className="text-sm text-[#5D0124]">
              Published
            </p>
            <p className="mt-2 text-3xl font-bold text-[#25000E]">
              {publishedCount}
            </p>
            <p className="mt-1 text-xs text-[#5D0124]">
              Successfully published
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
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                isEditor
                  ? "Search work, client or type..."
                  : "Search content, client or type..."
              }
              className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] py-2.5 pl-10 pr-4 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B] focus:ring-2 focus:ring-[#70012B]/10"
            />
          </div>

          {isAdmin && (
            <>
              <select
                value={priorityFilter}
                onChange={(event) =>
                  setPriorityFilter(event.target.value)
                }
                className="rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-4 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
              >
                <option value="All">All Priorities</option>

                {priorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>

              {highPriorityCount > 0 && (
                <div className="flex items-center justify-center rounded-xl border border-[#70012B] bg-[#F8F3E7] px-4 py-2.5 text-xs font-semibold text-[#70012B]">
                  {highPriorityCount} high priority
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* KANBAN */}
      <div className="mt-6">
        {loading ? (
          <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-12 text-center">
            <p className="text-sm text-[#5D0124]">
              Loading content...
            </p>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-[#70012B] bg-[#380116] p-10 text-center">
            <p className="text-sm font-semibold text-[#FFFFFF]">
              Something went wrong
            </p>

            <p className="mt-1 text-xs text-[#D9BFC3]">
              {loadError}
            </p>
          </div>
        ) : (
          <div className={isEditor ? "pb-4" : "overflow-x-auto pb-4"}>
            <div className={isEditor ? "w-full" : "flex min-w-0 gap-4"}>
              {isEditor ? (
                <StageColumn stage="Editing" />
              ) : (
                stages.map((stage) => (
                  <StageColumn
                    key={stage}
                    stage={stage}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* ADMIN MODAL ONLY */}
      {isAdmin && isModalOpen && (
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
                  {editingContent
                    ? "Edit Content"
                    : "Add Content"}
                </h2>

                <p className="mt-0.5 text-xs text-[#5D0124]">
                  {editingContent
                    ? "Update content details."
                    : "Add a new piece of content."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-[#5D0124] hover:bg-[#D9BFC3]"
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-4 p-5"
            >
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Content Title *
                </label>

                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Diwali Campaign Reel"
                  required
                  className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Client
                  </label>

                  <select
                    value={form.clientId}
                    onChange={handleClientChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  >
                    <option value="">No client</option>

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
                    Content Type
                  </label>

                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  >
                    {contentTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Assigned To
                  </label>

                  <div className="relative">
                    <UserRound
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5D0124]"
                    />

                    <input
                      type="text"
                      name="assignedTo"
                      value={form.assignedTo}
                      onChange={handleChange}
                      placeholder="Team member"
                      className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] py-2.5 pl-9 pr-3.5 text-sm text-[#25000E] outline-none placeholder:text-[#5D0124] focus:border-[#70012B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Deadline
                  </label>

                  <div className="relative">
                    <CalendarDays
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5D0124]"
                    />

                    <input
                      type="date"
                      name="deadline"
                      value={form.deadline}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] py-2.5 pl-9 pr-3.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Priority
                  </label>

                  <select
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  >
                    {priorities.map((priority) => (
                      <option
                        key={priority}
                        value={priority}
                      >
                        {priority}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Stage
                  </label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#D9BFC3] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#25000E] outline-none focus:border-[#70012B]"
                  >
                    {stages.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Notes
                </label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Add notes or requirements..."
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
                    : editingContent
                    ? "Save Changes"
                    : "Add Content"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Content;
