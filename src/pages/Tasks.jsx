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
  CheckSquare,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  UserRound,
  ChevronRight,
  FileText,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { db } from "../firebase/config";

const stages = [
  "To Do",
  "In Progress",
  "Review",
  "Completed",
];

const priorities = ["Low", "Medium", "High"];

const initialForm = {
  title: "",
  clientId: "",
  clientName: "",
  assignedTo: "",
  dueDate: "",
  priority: "Medium",
  status: "To Do",
  notes: "",
};

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [clients, setClients] = useState([]);
  const [content, setContent] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [editingTask, setEditingTask] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] =
    useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  /* --------------------------------
     LOAD TASKS
  -------------------------------- */

  useEffect(() => {
    setLoading(true);
    setError("");

    const unsubscribe = onSnapshot(
      collection(db, "tasks"),
      (snapshot) => {
        const data = snapshot.docs.map((task) => ({
          id: task.id,
          ...task.data(),
        }));

        setTasks(data);
        setLoading(false);
      },
      (error) => {
        console.error("Error loading tasks:", error);
        setError("Unable to load tasks. Please check your connection and try again.");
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
        setError("Unable to load clients. Please try again.");
      }
    );

    return () => unsubscribe();
  }, []);

  /* --------------------------------
     LOAD CONTENT
  -------------------------------- */

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "content"),
      (snapshot) => {
        const data = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setContent(data);
      },
      (error) => {
        console.error("Error loading content:", error);
        setError("Unable to load content. Please try again.");
      }
    );

    return () => unsubscribe();
  }, []);

  /* --------------------------------
     FILTER
  -------------------------------- */

  const filteredTasks = useMemo(() => {
    const query = search.toLowerCase().trim();

    return tasks.filter((task) => {
      const matchesSearch =
        !query ||
        task.title?.toLowerCase().includes(query) ||
        task.clientName
          ?.toLowerCase()
          .includes(query) ||
        task.assignedTo
          ?.toLowerCase()
          .includes(query);

      const matchesPriority =
        priorityFilter === "All" ||
        task.priority === priorityFilter;

      return matchesSearch && matchesPriority;
    });
  }, [tasks, search, priorityFilter]);

  /* --------------------------------
     SUMMARY
  -------------------------------- */

  const activeTasks = tasks.filter(
    (task) => task.status !== "Completed"
  ).length;

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const reviewTasks = tasks.filter(
    (task) => task.status === "Review"
  ).length;

  const highPriorityTasks = tasks.filter(
    (task) =>
      task.priority === "High" &&
      task.status !== "Completed"
  ).length;

  /* --------------------------------
     HELPERS
  -------------------------------- */

  const formatDate = (date) => {
    if (!date) return "No due date";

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
    if (!date || status === "Completed") {
      return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(date);
    dueDate.setHours(0, 0, 0, 0);

    return dueDate < today;
  };

  const getPriorityClass = (priority) => {
    switch (priority) {
      case "High":
        return "border-[#25000E] bg-[#25000E] text-[#F8F3E7]";

      case "Medium":
        return "border-[#5D0124] bg-[#5D0124] text-[#F8F3E7]";

      case "Low":
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";

      default:
        return "border-[#D9BFC3] bg-[#D9BFC3] text-[#25000E]";
    }
  };

  const getStageClass = (stage) => {
    switch (stage) {
      case "To Do":
        return "bg-[#D9BFC3] text-[#25000E]";

      case "In Progress":
        return "bg-[#5D0124] text-[#F8F3E7]";

      case "Review":
        return "bg-[#5D0124] text-[#F8F3E7]";

      case "Completed":
        return "bg-[#4B011D] text-[#F8F3E7]";

      default:
        return "bg-[#D9BFC3] text-[#25000E]";
    }
  };

  /* --------------------------------
     MODAL
  -------------------------------- */

  const openAddModal = (stage = "To Do") => {
    setEditingTask(null);

    setForm({
      ...initialForm,
      status: stage,
    });

    setIsModalOpen(true);
  };

  const openEditModal = (task) => {
    const recoveredContent =
      task.contentId
        ? content.find((item) => item.id === task.contentId)
        : findMatchingContent(task);

    setEditingTask(task);

    setForm({
      title: task.title || "",
      clientId: task.clientId || "",
      clientName: task.clientName || "",
      contentId: task.contentId || recoveredContent?.id || "",
      contentTitle:
        task.contentTitle ||
        recoveredContent?.title ||
        "",
      assignedTo: task.assignedTo || "",
      dueDate: task.dueDate || "",
      priority: task.priority || "Medium",
      status: task.status || "To Do",
      notes: task.notes || "",
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setEditingTask(null);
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

    const selectedClient = clients.find(
      (client) => client.id === clientId
    );

    const matchingClientContent = content.filter(
      (item) => item.clientId === clientId
    );

    const autoLinkedContent =
      matchingClientContent.length === 1
        ? matchingClientContent[0]
        : null;

    setForm((previous) => ({
      ...previous,
      clientId,
      clientName: selectedClient?.name || "",
      contentId: autoLinkedContent?.id || "",
      contentTitle: autoLinkedContent?.title || "",
    }));
  };

  const handleContentChange = (event) => {
    const contentId = event.target.value;

    const selectedContent = content.find(
      (item) => item.id === contentId
    );

    setForm((previous) => ({
      ...previous,
      contentId,
      contentTitle: selectedContent?.title || "",
    }));
  };

  const findMatchingContent = (task) => {
    const taskTitle = task.title?.trim().toLowerCase();

    if (!taskTitle) return null;

    const matches = content.filter((item) => {
      const sameTitle =
        item.title?.trim().toLowerCase() === taskTitle;

      const sameClient =
        !task.clientId ||
        item.clientId === task.clientId;

      return sameTitle && sameClient;
    });

    return matches.length === 1 ? matches[0] : null;
  };

  const clientContent = content.filter(
    (item) => !form.clientId || item.clientId === form.clientId
  );

  /* --------------------------------
     ADD / EDIT
  -------------------------------- */

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setError("Please enter a task title.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const taskData = {
        title: form.title.trim(),
        clientId: form.clientId,
        clientName: form.clientName,
        contentId: form.contentId,
        contentTitle: form.contentTitle,
        assignedTo: form.assignedTo.trim(),
        dueDate: form.dueDate,
        priority: form.priority,
        status: form.status,
        notes: form.notes.trim(),
      };

      if (editingTask) {
        await updateDoc(
          doc(db, "tasks", editingTask.id),
          {
            ...taskData,
            updatedAt: serverTimestamp(),
          }
        );
      } else {
        await addDoc(collection(db, "tasks"), {
          ...taskData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      closeModal();
    } catch (error) {
      console.error("Error saving task:", error);
      setError("Something went wrong while saving the task.");
    } finally {
      setSaving(false);
    }
  };

  /* --------------------------------
     DELETE
  -------------------------------- */

  const handleDelete = async (task) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      await deleteDoc(doc(db, "tasks", task.id));
    } catch (error) {
      console.error("Error deleting task:", error);
      setError("Something went wrong while deleting the task.");
    }
  };

  /* --------------------------------
     MOVE STAGE
  -------------------------------- */

  const moveToStage = async (task, newStage) => {
    if (task.status === newStage) return;

    try {
      setError("");
      await updateDoc(doc(db, "tasks", task.id), {
        status: newStage,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error moving task:", error);
      setError("Unable to move the task.");
    }
  };

  /* --------------------------------
     TASK CARD
  -------------------------------- */

  const TaskCard = ({ task }) => {
    const currentStageIndex = stages.indexOf(
      task.status
    );

    const nextStage =
      currentStageIndex >= 0 &&
      currentStageIndex < stages.length - 1
        ? stages[currentStageIndex + 1]
        : null;

    const previousStage =
      currentStageIndex > 0
        ? stages[currentStageIndex - 1]
        : null;

    return (
      <div className="rounded-xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 shadow-sm transition hover:-translate-y-[1px] hover:shadow-md">

        {/* TITLE */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold leading-5 text-[#25000E]">
              {task.title || "Untitled task"}
            </h3>

            {task.clientName && (
              <p className="mt-1 truncate text-xs text-[#5D0124]">
                {task.clientName}
              </p>
            )}

            <p className="mt-1 truncate text-[11px] font-medium text-[#70012B]">
              Content · {task.contentTitle || "Not linked"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => openEditModal(task)}
            className="shrink-0 rounded-lg p-1.5 text-[#5D0124] hover:bg-[#D9BFC3] hover:text-[#70012B]"
            aria-label="Edit task"
          >
            <Pencil size={15} />
          </button>
        </div>

        {/* BADGES */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${getStageClass(
              task.status
            )}`}
          >
            {task.status}
          </span>

          {task.priority && (
            <span
              className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${getPriorityClass(
                task.priority
              )}`}
            >
              {task.priority}
            </span>
          )}
        </div>

        {/* DETAILS */}
        <div className="mt-4 space-y-2">
          {task.assignedTo && (
            <div className="flex items-center gap-2 text-xs text-[#5D0124]">
              <UserRound
                size={13}
                className="shrink-0"
              />

              <span className="truncate">
                {task.assignedTo}
              </span>
            </div>
          )}

          {task.dueDate && (
            <div
              className={`flex items-center gap-2 text-xs ${
                isOverdue(task.dueDate, task.status)
                  ? "font-medium text-red-600"
                  : "text-[#5D0124]"
              }`}
            >
              <CalendarDays
                size={13}
                className="shrink-0"
              />

              <span>
                {isOverdue(
                  task.dueDate,
                  task.status
                )
                  ? "Overdue · "
                  : ""}
                {formatDate(task.dueDate)}
              </span>
            </div>
          )}
        </div>

        {/* NOTES */}
        {task.notes && (
          <div className="mt-3 rounded-lg bg-[#F8F3E7] p-2.5">
            <div className="flex items-start gap-2">
              <FileText
                size={13}
                className="mt-0.5 shrink-0 text-[#70012B]"
              />

              <p className="line-clamp-2 text-[11px] leading-4 text-[#5D0124]">
                {task.notes}
              </p>
            </div>
          </div>
        )}

        {/* ACTIONS */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#D9BFC3] pt-3">
          <div className="flex min-w-0 gap-1.5">
            {previousStage && (
              <button
                type="button"
                onClick={() =>
                  moveToStage(task, previousStage)
                }
                className="rounded-lg border border-[#D9BFC3] bg-[#F8F3E7] px-2 py-1.5 text-[10px] font-medium text-[#5D0124] hover:bg-[#F8F3E7]"
                title={`Move to ${previousStage}`}
              >
                ←
              </button>
            )}

            {nextStage && (
              <button
                type="button"
                onClick={() =>
                  moveToStage(task, nextStage)
                }
                className="flex items-center gap-1 rounded-lg bg-[#70012B] px-2.5 py-1.5 text-[10px] font-medium text-[#F8F3E7] hover:bg-[#5D0124]"
                title={`Move to ${nextStage}`}
              >
                Next
                <ChevronRight size={12} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleDelete(task)}
            className="rounded-lg p-1.5 text-[#70012B] hover:bg-[#D9BFC3]"
            aria-label="Delete task"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    );
  };

  /* --------------------------------
     STAGE COLUMN
  -------------------------------- */

  const StageColumn = ({ stage }) => {
    const stageTasks = filteredTasks.filter(
      (task) => task.status === stage
    );

    return (
      <div className="flex w-[285px] shrink-0 flex-col rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-3 sm:w-[310px]">

        {/* HEADER */}
        <div className="mb-3 flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2">
            <div
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                stage === "Completed"
                  ? "bg-[#4B011D]"
                  : stage === "Review"
                  ? "bg-[#5D0124]"
                  : stage === "In Progress"
                  ? "bg-[#70012B]"
                  : "bg-[#70012B]"
              }`}
            />

            <h2 className="truncate text-sm font-semibold text-[#25000E]">
              {stage}
            </h2>
          </div>

          <span className="shrink-0 rounded-full bg-[#F8F3E7] px-2 py-1 text-[10px] font-semibold text-[#5D0124]">
            {stageTasks.length}
          </span>
        </div>

        {/* TASKS */}
        <div className="min-h-[180px] space-y-3">
          {stageTasks.length === 0 ? (
            <div className="flex min-h-[150px] items-center justify-center rounded-xl border border-dashed border-[#D8CAC2] bg-[#F8F3E7]/60 p-5 text-center">
              <div>
                <CheckSquare
                  size={20}
                  className="mx-auto text-[#D9BFC3]"
                />

                <p className="mt-2 text-[11px] text-[#D9BFC3]">
                  No tasks here
                </p>
              </div>
            </div>
          ) : (
            stageTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
              />
            ))
          )}
        </div>

        {/* ADD */}
        <button
          type="button"
          onClick={() => openAddModal(stage)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D9BFC3] bg-transparent px-3 py-2 text-xs font-medium text-[#5D0124] transition hover:border-[#70012B] hover:bg-[#F8F3E7] hover:text-[#70012B]"
        >
          <Plus size={14} />
          Add Task
        </button>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1600px]">

      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-[#D9BFC3]">
            Task Management
          </p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Tasks
          </h1>

          <p className="mt-1 text-sm text-[#D9BFC3]">
            Manage the individual work items needed to complete your content.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAddModal()}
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
          Add Task
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-4 text-[#25000E]">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />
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
        <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 text-[#25000E] shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-[#5D0124]">
                Active Tasks
              </p>
              <p className="mt-2 text-3xl font-bold text-[#25000E]">
                {activeTasks}
              </p>
              <p className="mt-1 text-xs text-[#5D0124]">
                Tasks in progress
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D9BFC3] text-[#70012B]">
              <CheckSquare size={19} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
          <p className="text-sm font-medium text-[#5D0124]">To Do</p>
          <p className="mt-2 text-3xl font-bold text-[#25000E]">
            {tasks.filter((task) => task.status === "To Do").length}
          </p>
          <p className="mt-1 text-xs text-[#5D0124]">
            Waiting to be started
          </p>
        </div>

        <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
          <p className="text-sm font-medium text-[#5D0124]">
            In Review
          </p>
          <p className="mt-2 text-3xl font-bold text-[#25000E]">
            {reviewTasks}
          </p>
          <p className="mt-1 text-xs text-[#5D0124]">
            Waiting for approval
          </p>
        </div>

        <div className="rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-5 shadow-sm">
          <p className="text-sm font-medium text-[#5D0124]">
            Completed
          </p>
          <p className="mt-2 text-3xl font-bold text-[#25000E]">
            {completedTasks}
          </p>
          <p className="mt-1 text-xs text-[#5D0124]">
            Finished tasks
          </p>
        </div>
      </div>

      {/* SEARCH */}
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
              placeholder="Search content, client or type..."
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
            value={priorityFilter}
            onChange={(event) =>
              setPriorityFilter(event.target.value)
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
            <option value="All">All Priorities</option>

            {priorities.map((priority) => (
              <option
                key={priority}
                value={priority}
              >
                {priority}
              </option>
            ))}
          </select>

          {highPriorityTasks > 0 && (
            <div className="flex items-center justify-center rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs font-medium text-[#5D0124]">
              {highPriorityTasks} high priority
            </div>
          )}
        </div>
      </div>

      {/* KANBAN */}
      <div className="mt-6">
        {loading ? (
          <div className="overflow-x-auto pb-4">
            <div className="flex min-w-max gap-4">
              {stages.map((stage) => (
                <div
                  key={stage}
                  className="w-[285px] shrink-0 animate-pulse rounded-2xl border border-[#D9BFC3] bg-[#F8F3E7] p-3 sm:w-[310px]"
                >
                  <div className="mb-4 flex items-center justify-between px-1">
                    <div className="h-4 w-24 rounded bg-[#D9BFC3]" />
                    <div className="h-6 w-6 rounded-full bg-[#D9BFC3]" />
                  </div>
                  <div className="space-y-3">
                    {[1, 2].map((item) => (
                      <div
                        key={item}
                        className="h-40 rounded-xl border border-[#D9BFC3] bg-[#F8F3E7]"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9BFC3] bg-[#F8F3E7] p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D9BFC3] text-[#70012B]">
              <CheckSquare size={25} />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#25000E]">
              No tasks yet
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[#5D0124]">
              Add your first task to start organizing your workflow.
            </p>
            <button
              type="button"
              onClick={() => openAddModal()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#70012B] px-4 py-2.5 text-sm font-medium text-[#F8F3E7] hover:bg-[#5D0124]"
            >
              <Plus size={17} />
              Add Task
            </button>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9BFC3] bg-[#F8F3E7] p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D9BFC3] text-[#70012B]">
              <Search size={23} />
            </div>
            <h3 className="mt-4 text-base font-semibold text-[#25000E]">
              No matching tasks
            </h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[#5D0124]">
              Try changing your search or priority filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto pb-4">
            <div className="flex min-w-max gap-4">
              {stages.map((stage) => (
                <StageColumn
                  key={stage}
                  stage={stage}
                />
              ))}
            </div>
          </div>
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
                  {editingTask
                    ? "Edit Task"
                    : "Add Task"}
                </h2>

                <p className="mt-0.5 text-xs text-[#5D0124]">
                  {editingTask
                    ? "Update task details."
                    : "Add a new task to the workflow."}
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
                  Task Title *
                </label>

                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Edit client reel"
                  required
                  className="
                    w-full rounded-xl border border-[#D9BFC3]
                    bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                    text-[#25000E] outline-none
                    placeholder:text-[#5D0124]
                    focus:border-[#70012B]
                    focus:ring-2 focus:ring-[#70012B]/10
                  "
                />
              </div>

              {/* CLIENT + ASSIGNEE */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                    Client
                  </label>

                  <select
                    value={form.clientId}
                    onChange={handleClientChange}
                    className="
                      w-full rounded-xl border border-[#D9BFC3]
                      bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                      text-[#25000E] outline-none
                      focus:border-[#70012B]
                      focus:ring-2 focus:ring-[#70012B]/10
                    "
                  >
                    <option value="">
                      No client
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
                    Assigned To
                  </label>

                  <div className="relative">
                    <UserRound
                      size={15}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D9BFC3]"
                    />

                    <input
                      type="text"
                      name="assignedTo"
                      value={form.assignedTo}
                      onChange={handleChange}
                      placeholder="Team member"
                      className="
                        w-full rounded-xl border border-[#D9BFC3]
                        bg-[#F8F3E7] py-2.5 pl-9 pr-3.5 text-sm
                        text-[#25000E] outline-none
                        placeholder:text-[#5D0124]
                        focus:border-[#70012B]
                        focus:ring-2 focus:ring-[#70012B]/10
                      "
                    />
                  </div>
                </div>
              </div>

              {/* CONTENT */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#25000E]">
                  Linked Content
                </label>

                <select
                  value={form.contentId}
                  onChange={handleContentChange}
                  className="
                    w-full rounded-xl border border-[#D9BFC3]
                    bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                    text-[#25000E] outline-none
                    focus:border-[#70012B]
                    focus:ring-2 focus:ring-[#70012B]/10
                  "
                >
                  <option value="">
                    No content
                  </option>

                  {clientContent.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>

                <p className="mt-1 text-[10px] text-[#5D0124]">
                  {form.contentId
                    ? "This task is linked to this content."
                    : "Select the content this task belongs to."}
                </p>
              </div>

              {/* DUE DATE + PRIORITY */}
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
                    Priority
                  </label>

                  <select
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                    className="
                      w-full rounded-xl border border-[#D9BFC3]
                      bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                      text-[#25000E] outline-none
                      focus:border-[#70012B]
                      focus:ring-2 focus:ring-[#70012B]/10
                    "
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
              </div>

              {/* STATUS */}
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
                  {stages.map((stage) => (
                    <option
                      key={stage}
                      value={stage}
                    >
                      {stage}
                    </option>
                  ))}
                </select>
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
                  placeholder="Add task details or instructions..."
                  rows={4}
                  className="
                    w-full resize-none rounded-xl
                    border border-[#D9BFC3]
                    bg-[#F8F3E7] px-3.5 py-2.5 text-sm
                    text-[#25000E] outline-none
                    placeholder:text-[#5D0124]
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
                  {saving && (
                    <RefreshCw size={15} className="mr-2 inline animate-spin" />
                  )}
                  {saving
                    ? "Saving..."
                    : editingTask
                    ? "Save Changes"
                    : "Add Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Tasks;