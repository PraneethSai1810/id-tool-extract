def split_name_at_last_space(name: str | None) -> tuple[str | None, str | None]:
    if not name or not name.strip():
        return None, None

    parts = name.split()
    if len(parts) == 1:
        return parts[0], None

    return " ".join(parts[:-1]), parts[-1]
