import type { ReactNode } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import type { FamilyTab, FamilyTreeProps } from "../contract";
import { FamilyTreeView } from "../FamilyTreeView";
import { PlainButton } from "../parts";
import { FamilyCanvas } from "./FamilyCanvas";
import { RangeSlider } from "./RangeSlider";

function Scroll({ children }: { children: ReactNode }) {
  return (
    <ScrollView className="flex-1" contentContainerClassName="p-2.5 pb-28">
      {children}
    </ScrollView>
  );
}

/** Only when the app gives no tabs of its own. */
function PlainTabs({ tabs }: { tabs: FamilyTab[] }) {
  return (
    <View className="flex-row gap-2">
      {tabs.map((t) => (
        <PlainButton key={t.key} label={t.label} onPress={t.onPress} />
      ))}
    </View>
  );
}

/** A picture filling its box. */
export function FamilyPicture({ uri, label }: { uri: string; label: string }) {
  return <Image source={{ uri }} accessibilityLabel={label} style={StyleSheet.absoluteFill} resizeMode="cover" />;
}

export function FamilyTree(props: FamilyTreeProps) {
  return <FamilyTreeView {...props} Tabs={props.Tabs ?? PlainTabs} Canvas={FamilyCanvas} Scroll={Scroll} RangeSlider={RangeSlider} />;
}
