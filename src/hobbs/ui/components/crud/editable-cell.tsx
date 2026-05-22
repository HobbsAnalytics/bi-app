import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface EditableCellProps {
  value: string | number | null;
  columnType: string;
  isEditable: boolean;
  onChange: (newValue: string | number | null) => void;
  isModified?: boolean;
}

export function EditableCell({
  value,
  columnType,
  isEditable,
  onChange,
  isModified = false,
}: EditableCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState<string>(value?.toString() ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleDoubleClick = () => {
    if (isEditable) {
      setEditValue(value?.toString() ?? "");
      setIsEditing(true);
    }
  };

  const handleBlur = () => {
    setIsEditing(false);
    commitChange();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      setIsEditing(false);
      commitChange();
    } else if (e.key === "Escape") {
      setIsEditing(false);
      setEditValue(value?.toString() ?? "");
    }
  };

  const commitChange = () => {
    let newValue: string | number | null = editValue;

    if (editValue === "" || editValue === "null") {
      newValue = null;
    } else if (columnType === "BIGINT" || columnType === "INT") {
      const parsed = parseInt(editValue, 10);
      newValue = isNaN(parsed) ? null : parsed;
    } else if (columnType === "DECIMAL") {
      const parsed = parseFloat(editValue);
      newValue = isNaN(parsed) ? null : parsed;
    }

    if (newValue !== value) {
      onChange(newValue);
    }
  };

  const getInputType = () => {
    if (columnType === "BIGINT" || columnType === "INT" || columnType === "DECIMAL") {
      return "number";
    }
    if (columnType === "DATE") {
      return "date";
    }
    return "text";
  };

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        type={getInputType()}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="h-7 px-1 py-0 text-sm"
      />
    );
  }

  return (
    <div
      onDoubleClick={handleDoubleClick}
      className={cn(
        "min-h-[28px] px-1 py-1 cursor-default truncate",
        isEditable && "cursor-pointer hover:bg-muted/50",
        isModified && "bg-yellow-100 dark:bg-yellow-900/30"
      )}
      title={isEditable ? "Double-click to edit" : undefined}
    >
      {value === null ? (
        <span className="text-muted-foreground italic">NULL</span>
      ) : (
        String(value)
      )}
    </div>
  );
}
