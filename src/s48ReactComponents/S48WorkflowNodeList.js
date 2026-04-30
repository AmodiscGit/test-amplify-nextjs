import { useWorkflowNodeList } from "src/s48/Hooks/useLists";
import S48List from "./S48List";

// Simple wrapper that owns the fetching via useWorkflowNodeList
// Props:
// - nodeId: string
// - plus all S48List props (hrefFor, labelFor, emptyText, ulStyle, liStyle, ItemComponent)
export default function S48WorkflowNodeList({
  nodeId,
  sx,
  itemSx,
  ulStyle,
  liStyle,
  hoverColor,
  spacing,
  loadingText,
  ...listProps
}) {
  const data = useWorkflowNodeList({ nodeId });
  const ready = Boolean(nodeId);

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
