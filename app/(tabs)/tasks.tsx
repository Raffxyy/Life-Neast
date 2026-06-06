import { Screen } from '@/components/layout/screen';
import { EmptyState } from '@/components/ui/empty-state';
import { FloatingAddButton } from '@/components/ui/FloatingAddButton';
import { TaskCard } from '@/components/tasks/task-card';
import { TaskFormModal } from '@/components/tasks/task-form-modal';
import { TaskFilter, TaskFilterValue } from '@/components/tasks/task-filter';
import { useTaskStore } from '@/store/taskStore';
import { useAppTheme } from '@/store/themeStore';
import { NewTaskInput, Task } from '@/types/task';
import { confirmDelete } from '@/utils/alerts';
import { formatTaskDeadline } from '@/utils/taskDate';
import { StyleSheet, Text, View } from 'react-native';
import { useMemo, useState } from 'react';

function isTodayTask(task: Task) {
  const dueDate = new Date(task.dueAt);
  const now = new Date();

  return (
    dueDate.getFullYear() === now.getFullYear() &&
    dueDate.getMonth() === now.getMonth() &&
    dueDate.getDate() === now.getDate()
  );
}

function filterTasks(tasks: Task[], activeFilter: TaskFilterValue) {
  if (activeFilter === 'today') {
    return tasks.filter((task) => isTodayTask(task) && !task.completed);
  }

  if (activeFilter === 'priority') {
    return tasks.filter((task) => task.priority === 'high' && !task.completed);
  }

  if (activeFilter === 'done') {
    return tasks.filter((task) => task.completed);
  }

  return tasks;
}

function sortTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (!a.completed && !b.completed) {
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    }

    const aCompletedTime = new Date(a.completedAt ?? a.dueAt).getTime();
    const bCompletedTime = new Date(b.completedAt ?? b.dueAt).getTime();
    return bCompletedTime - aCompletedTime;
  });
}

export default function TasksScreen() {
  const { colors } = useAppTheme();
  const tasks = useTaskStore((state) => state.tasks);
  const addTask = useTaskStore((state) => state.addTask);
  const updateTask = useTaskStore((state) => state.updateTask);
  const deleteTask = useTaskStore((state) => state.deleteTask);
  const completeTask = useTaskStore((state) => state.completeTask);
  const [activeFilter, setActiveFilter] = useState<TaskFilterValue>('all');
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const sortedTasks = useMemo(() => sortTasks(tasks), [tasks]);
  const activeTasksCount = sortedTasks.filter((task) => !task.completed).length;
  const doneTodayCount = sortedTasks.filter((task) => task.completed && isTodayTask(task)).length;
  const visibleTasks = useMemo(() => filterTasks(sortedTasks, activeFilter), [activeFilter, sortedTasks]);

  function handleAddTask(task: NewTaskInput) {
    addTask(task);
    setIsAddModalVisible(false);
  }

  function handleUpdateTask(task: NewTaskInput) {
    if (!editingTask) {
      return;
    }

    updateTask(editingTask.id, task);
    setEditingTask(null);
  }

  function handleDeleteTask(task: Task) {
    confirmDelete({
      title: 'Hapus tugas?',
      message: 'Tugas ini akan dihapus dari daftar.',
      onConfirm: () => deleteTask(task.id),
    });
  }

  return (
    <Screen
      contentBottomPadding={128}
      floatingAction={<FloatingAddButton onPress={() => setIsAddModalVisible(true)} />}>
      <View style={styles.screenBody}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Tugas Saya</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {activeTasksCount} task aktif dan {doneTodayCount} selesai hari ini
          </Text>
        </View>

        <TaskFilter activeFilter={activeFilter} onChange={setActiveFilter} />

        <View style={styles.taskList}>
          {visibleTasks.length > 0 ? (
            visibleTasks.map((task) => (
              <TaskCard
                category={task.category}
                completed={task.completed}
                deadlineLabel={formatTaskDeadline(task.dueAt)}
                description={task.description}
                key={task.id}
                onComplete={() => completeTask(task.id)}
                onDelete={() => handleDeleteTask(task)}
                onEdit={() => setEditingTask(task)}
                priority={task.priority}
                reminderEnabled={task.reminderEnabled}
                reminderMinutesBefore={task.reminderMinutesBefore}
                title={task.title}
              />
            ))
          ) : (
            <EmptyState
              title="Belum ada tugas"
              description="Tambahkan tugas pertama kamu hari ini"
            />
          )}
        </View>
      </View>
      <TaskFormModal
        onClose={() => setIsAddModalVisible(false)}
        onSubmit={handleAddTask}
        visible={isAddModalVisible}
      />
      <TaskFormModal
        editingTask={editingTask}
        onClose={() => setEditingTask(null)}
        onSubmit={handleUpdateTask}
        visible={Boolean(editingTask)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenBody: {
    flex: 1,
    gap: 20,
    minHeight: 640,
  },
  header: {
    gap: 8,
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 0,
    lineHeight: 35,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    lineHeight: 20,
  },
  taskList: {
    gap: 14,
    marginTop: 2,
  },
});
