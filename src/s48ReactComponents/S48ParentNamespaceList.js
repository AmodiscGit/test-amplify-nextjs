import { useParentNamespaceList } from "src/s48/Hooks/useLists";
import S48List from "./S48List";
import { useTheme } from "@mui/material/styles";

// Simple wrapper that owns the fetching via useParentNamespaceList
// Props:
// - parentId: string
// - namespace: string
// - plus all S48List props (hrefFor, labelFor, emptyText, ulStyle, liStyle)
export default function S48ParentNamespaceList({
  parentId,
  namespace,
  sx,
  itemSx,
  ulStyle,
  liStyle,
  hoverColor,
  spacing,
  loadingText,
  hideWhenEmpty = false,
  loadingBoxSx,
  loadingBoxStyle,
  ...listProps
}) {

  const data = useParentNamespaceList({ parentId, namespace });
  const ready = Boolean(parentId && namespace);
  const theme = useTheme();
  const isLoading = ready !== false && (data == null || data?.loaded === false);
  const count =
    typeof data?.count === "number"
      ? data.count
      : Array.isArray(data?.objects)
      ? data.objects.length
      : 0;
  const searchApplied = Boolean(data?.searchApplied);

  if (hideWhenEmpty && !isLoading && !searchApplied && count === 0) {
    return null;
  }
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

  const mergedLoadingBoxSx = {
    ...(loadingBoxSx || {}),
    ...(loadingBoxSx?.darkBackgroundColor ? { backgroundColor: theme.palette.mode === "dark" ? loadingBoxSx.darkBackgroundColor : loadingBoxSx.backgroundColor } : {}),
  }

  const mergedLoadingBoxStyle = {
    ...(loadingBoxStyle || {}),
  }
  return (
    <S48List
      data={data}
      ulStyle={mergedUlStyle}
      liStyle={mergedLiStyle}
      spacing={spacing}
      ready={ready}
      loadingText={loadingText}
      loadingBoxStyle={mergedLoadingBoxStyle}
      loadingBoxSx={mergedLoadingBoxSx}
      {...listProps}
    />
  );
}
