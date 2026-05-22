import re


def fix_metric_view_yaml(yaml: str) -> str:
    fixed = yaml

    # Replace all date_time/timestamp/datetime format types with simple date
    fixed = re.sub(
        r"^(\s+type:\s*)(?:timestamp|datetime|date_time)\s*$",
        r"\g<1>date",
        fixed,
        flags=re.MULTILINE,
    )

    # Remove all time_format lines (not valid for type: date)
    fixed = re.sub(r"^\s+time_format:.*$", "", fixed, flags=re.MULTILINE)

    # Fix UPPERCASE date_format values -> lowercase
    def _lower_date_format(m: re.Match) -> str:
        return f"{m.group(1)}{m.group(2).lower()}"

    fixed = re.sub(
        r"^(\s+date_format:\s*)([A-Z][A-Z_]+)\s*$",
        _lower_date_format,
        fixed,
        flags=re.MULTILINE,
    )

    # Normalize date_format to year_month_day
    fixed = re.sub(
        r"^(\s+date_format:\s*)(?:year_month_day_hour_minute_second|year_month|year|month_day|locale_\w+)\s*$",
        r"\g<1>year_month_day",
        fixed,
        flags=re.MULTILINE,
    )

    # Quote display_name values starting with special YAML characters
    fixed = re.sub(
        r'^(\s+display_name:\s*)([%@#!&*|>].*?)\s*$',
        r'\g<1>"\g<2>"',
        fixed,
        flags=re.MULTILINE,
    )

    # Process lines for: ensure date has date_format, ensure window has semiadditive
    lines = fixed.split("\n")
    result: list[str] = []
    for i, line in enumerate(lines):
        result.append(line)

        # After `type: date`, ensure `date_format` is present
        if re.match(r"^\s+type:\s*date\s*$", line):
            indent = re.match(r"^(\s+)", line)
            indent_str = indent.group(1) if indent else ""
            has_date_format = False
            for j in range(i + 1, len(lines)):
                next_line = lines[j]
                if next_line.strip() == "":
                    continue
                next_indent = re.match(r"^(\s*)", next_line)
                next_indent_str = next_indent.group(1) if next_indent else ""
                if len(next_indent_str) <= len(indent_str) and next_line.strip():
                    break
                if "date_format:" in next_line:
                    has_date_format = True
                    break
            if not has_date_format:
                result.append(f"{indent_str}date_format: year_month_day")

        # Fix window specs missing semiadditive
        if re.match(r"^\s+- order:\s", line):
            indent = re.match(r"^(\s+)", line)
            indent_str = indent.group(1) if indent else ""
            item_indent = indent_str + "  "
            has_semiadditive = False
            for j in range(i + 1, len(lines)):
                next_line = lines[j].rstrip()
                if next_line == "":
                    continue
                if lines[j].startswith(indent_str + "- ") or not lines[j].startswith(indent_str):
                    break
                if "semiadditive:" in lines[j]:
                    has_semiadditive = True
                    break
            if not has_semiadditive:
                result.append(f"{item_indent}semiadditive: last")

    fixed = "\n".join(result)

    # Remove consecutive blank lines
    fixed = re.sub(r"\n{3,}", "\n\n", fixed)

    # Fix invalid window range values
    fixed = re.sub(r"^(\s+range:\s*)month to date\s*$", r"\g<1>trailing 1 months", fixed, flags=re.MULTILINE)
    fixed = re.sub(r"^(\s+range:\s*)year to date\s*$", r"\g<1>trailing 12 months", fixed, flags=re.MULTILINE)
    fixed = re.sub(r"^(\s+range:\s*)week to date\s*$", r"\g<1>trailing 7 days", fixed, flags=re.MULTILINE)
    fixed = re.sub(r"^(\s+range:\s*)quarter to date\s*$", r"\g<1>trailing 3 months", fixed, flags=re.MULTILINE)

    return fixed
