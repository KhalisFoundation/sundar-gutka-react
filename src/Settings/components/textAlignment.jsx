import React, { useState } from "react";
import { useSelector } from "react-redux";
import { setTextAlignment } from "@common/actions";
import { STRINGS, constant } from "@common";
import { ListItemComponent, BottomSheetComponent } from "./comon";
import { getTextAlignments } from "./comon/strings";

const TextAlignment = () => {
  const [isVisible, toggleVisible] = useState(false);
  const textAlignment = useSelector((state) => state.textAlignment || constant.LEFT);
  const TEXT_ALIGNMENTS = getTextAlignments(STRINGS);

  return (
    <>
      <ListItemComponent
        icon="format-align-left"
        isAvatar={false}
        title={STRINGS.text_alignment}
        value={textAlignment}
        actionConstant={TEXT_ALIGNMENTS}
        onPressAction={() => toggleVisible(true)}
      />
      <BottomSheetComponent
        isVisible={isVisible}
        actionConstant={TEXT_ALIGNMENTS}
        value={textAlignment}
        toggleVisible={toggleVisible}
        title={STRINGS.text_alignment}
        action={setTextAlignment}
      />
    </>
  );
};

export default TextAlignment;
