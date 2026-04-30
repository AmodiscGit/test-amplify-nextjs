import { useParentList } from "src/s48/Hooks/useLists";
import S48List from "./S48List";

// Simple wrapper that owns the fetching via useParentList
// Props:
// - parentId: string
// - name?: string (optional list name)
// - plus all S48List props (hrefFor, labelFor, emptyText, ulStyle, liStyle, ItemComponent)
export default function S48ParentList({
  parentId,
  name,
  sx,
  itemSx,
  ulStyle,
  liStyle,
  hoverColor,
  spacing,
  loadingText,
  ...listProps
}) {
  const data = useParentList({ parentId, name });
  const ready = Boolean(parentId);

  const mergedUlStyle = {
    ...(sx || {}),
    ...(sx?.ul || {}),
    ...(ulStyle || {}),
  };

  const mergedLiStyle = {
    ...(sx?.li || {}),
    ...(itemSx || {}),
    ...(liStyle || {}),
    ...(hoverColor ? { "--s48-bg-hover": hoverColor } : {}),
  };

  return (
    <S48List
      data={data}
      ulStyle={mergedUlStyle}
      liStyle={mergedLiStyle}
      spacing={spacing}
      ready={ready}
      loadingText={loadingText}
      {...listProps}
    />
  );
}
