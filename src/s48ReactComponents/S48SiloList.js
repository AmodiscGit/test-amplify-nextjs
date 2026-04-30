import { useSiloList } from "src/s48/Hooks/useLists";
import S48List from "./S48List";

// Simple wrapper that owns the fetching via useSiloList
// Props:
// - layer?: 'A'|'B'|'C'|'D' (default 'A')
// - namespace: string
// - value: string
// - plus all S48List props (hrefFor, labelFor, emptyText, ulStyle, liStyle, ItemComponent)
export default function S48SiloList({
  layer = "A",
  namespace,
  value,
  sx,
  itemSx,
  ulStyle,
  liStyle,
  hoverColor,
  spacing,
  loadingText,
  ...listProps
}) {
  const data = useSiloList({ layer, namespace, value });
  const ready = Boolean(namespace && value);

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
