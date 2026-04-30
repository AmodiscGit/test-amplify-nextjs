import { useNamespaceList } from "src/s48/Hooks/useLists";
import S48List from "./S48List";

// Simple wrapper that owns the fetching via useNamespaceList
// Props:
// - namespace: string
// - name?: string (optional list name)
// - plus all S48List props (hrefFor, labelFor, emptyText, ulStyle, liStyle, ItemComponent)
// - sx: root styles; may include { ul, li } to target elements
// - itemSx: li styles (alias)
// - hoverColor: injects CSS var --s48-bg-hover on li
export default function S4NamespaceList({
  namespace,
  name,
  sx,
  itemSx,
  ulStyle,
  liStyle,
  hoverColor,
  spacing,
  ...listProps
}) {
  const data = useNamespaceList({ namespace, name });

  // Precedence: sx (root) < sx.ul < ulStyle
  const mergedUlStyle = {
    ...(sx || {}),
    ...(sx?.ul || {}),
    ...(ulStyle || {}),
  };

  // Precedence: sx.li < itemSx < liStyle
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
      {...listProps}
    />
  );
}
