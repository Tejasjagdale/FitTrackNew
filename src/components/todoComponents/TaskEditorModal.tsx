import {
  Dialog,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Button,
  Typography,
  Chip,
  Box,
  MenuItem,
  InputLabel,
  FormControl,
  Select,
  DialogActions
} from "@mui/material";

import {
  DatePicker,
  TimePicker
} from "@mui/x-date-pickers";

import {
  LocalizationProvider
} from "@mui/x-date-pickers/LocalizationProvider";

import {
  AdapterDayjs
} from "@mui/x-date-pickers/AdapterDayjs";

import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";

import dayjs from "dayjs";
import { routineTime } from "../../utils/istTime";
import { useState, useEffect } from "react";

import {
  Routine,
  Todo,
  Group,
  Priority
} from "../../types/todoModels";

interface Props {
  open: boolean;
  mode: "routine" | "todo";
  item: Routine | Todo | null;
  groups: Group[];
  onClose: () => void;
  onSave: (item: Routine | Todo) => void;
  onDelete?: (id: string) => void;
}

export default function TaskEditorModal({
  open, mode, item, groups, onClose, onSave, onDelete
}: Props) {

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [deadline, setDeadline] = useState<any>(null);
  const [time, setTime] = useState<any>(null);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {

    setError("");
    setTitle(item?.title ?? "");
    setPriority((item as any)?.priority ?? "medium");
    setGroupIds((item as any)?.groupIds ?? []);

    if (mode === "todo" && (item as Todo)?.deadline) {
      setDeadline(dayjs((item as Todo).deadline));
    } else {
      setDeadline(null);
    }

    if (mode === "routine" && (item as Routine)?.completeByTime) {
      const milliseconds = routineTime("2020-01-01", (item as Routine).completeByTime) - Date.parse("2020-01-01T00:00:00+05:30");
      setTime(Number.isFinite(milliseconds) ? dayjs("2020-01-01").add(milliseconds, "millisecond") : null);
    } else {
      setTime(null);
    }

  }, [item, mode]);

  const toggleGroup = (id: string) => {
    setGroupIds(prev =>
      prev.includes(id)
        ? prev.filter(g => g !== id)
        : [...prev, id]
    );
  };

  const handleSave = () => {

    if (!title.trim()) {
      setError("Title required");
      return;
    }

    if (mode === "todo" && deadline && !deadline.isValid()) {
      setError("Enter a valid deadline.");
      return;
    }

    if (mode === "routine" && time && !time.isValid()) {
      setError("Enter a valid routine time.");
      return;
    }

    setError("");

    if (mode === "routine") {
      onSave({
        id: item?.id ?? crypto.randomUUID(),
        title: title.trim(),
        priority,
        groupIds,
        repeatEveryDays: (item as Routine)?.repeatEveryDays ?? 1,
        completeByTime: time?.format("hh:mm A") ?? null,
        trackStreak: (item as Routine)?.trackStreak ?? true,
        history: (item as Routine)?.history ?? [],
        streak: (item as Routine)?.streak ?? { current: 0, longest: 0 },
        completedToday: (item as Routine)?.completedToday ?? null
      });
    } else {
      onSave({
        id: item?.id ?? crypto.randomUUID(),
        title: title.trim(),
        priority,
        groupIds,
        deadline: deadline?.format("YYYY-MM-DD") ?? null,
        createdAt: (item as Todo)?.createdAt ?? new Date().toISOString(),
        completedAt: (item as Todo)?.completedAt ?? null,
        status: (item as Todo)?.status ?? "pending"
      });
    }
  };

  return (
    <>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <Dialog
          className="fit-form-dialog"
          open={open}
          onClose={onClose}
          maxWidth="xs"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: 2,
              backdropFilter: "blur(20px)"
            }
          }}
        >
          <DialogTitle
            sx={{
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between"
            }}
          >
            {item ? "Edit" : "New"} {mode === "routine" ? "routine" : "task"}

            <IconButton aria-label="Close editor" onClick={onClose}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent>

            <Stack spacing={2} mt={1}>

              <TextField
                label="Title"
                fullWidth
                value={title}
                onChange={e => setTitle(e.target.value)}
              />

              <FormControl fullWidth size="small">
                <InputLabel
                  sx={{
                    color: "rgba(255,255,255,0.6)",
                    "&.Mui-focused": { color: "#00ffa6" }
                  }}
                >
                  Priority
                </InputLabel>

                <Select
                  label="Priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  sx={{
                    borderRadius: 2,
                    background:
                      "linear-gradient(180deg,rgba(255,255,255,0.04),rgba(255,255,255,0.02))",
                    backdropFilter: "blur(12px)",

                    ".MuiOutlinedInput-notchedOutline": {
                      borderColor: "rgba(0,255,170,0.15)"
                    },

                    "&:hover .MuiOutlinedInput-notchedOutline": {
                      borderColor: "rgba(0,255,170,0.35)"
                    },

                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                      borderColor: "#00ffa6"
                    }
                  }}
                  MenuProps={{
                    PaperProps: {
                      sx: {
                        mt: 1,
                        borderRadius: 2,
                        background: "#07130f",
                        border: "1px solid rgba(0,255,170,0.18)",
                        backdropFilter: "blur(16px)"
                      }
                    }
                  }}
                >
                  <MenuItem value="low">🟢 Low</MenuItem>
                  <MenuItem value="medium">🟡 Medium</MenuItem>
                  <MenuItem value="high">🔴 High</MenuItem>
                </Select>
              </FormControl>


              <Typography variant="caption">Groups</Typography>

              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                {groups.map(g => (
                  <Chip
                    key={g.id}
                    label={g.name}
                    onClick={() => toggleGroup(g.id)}
                    color={groupIds.includes(g.id) ? "primary" : "default"}
                  />
                ))}
              </Box>

              {mode === "routine" && (
                <TimePicker
                  ampm
                  label="Complete by (optional)"
                  value={time}
                  onChange={setTime}
                  minutesStep={1}          // ⭐ allows every minute
                />

              )}

              {mode === "todo" && (
                <DatePicker label="Deadline (optional)" value={deadline} onChange={setDeadline} />
              )}

              {error && <Typography color="error">{error}</Typography>}

            </Stack>
          </DialogContent>
          <DialogActions>
            {item && onDelete && (
              <Button color="error" onClick={() => setConfirmDelete(true)}>Delete</Button>
            )}
            <Button fullWidth variant="contained" onClick={handleSave}>Save</Button>
          </DialogActions>

        </Dialog>
      </LocalizationProvider>
      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
      >
        <DialogTitle>Delete task?</DialogTitle>

        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)}>
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (item && onDelete) {
                onDelete(item.id);
              }
              setConfirmDelete(false);
              onClose();
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
