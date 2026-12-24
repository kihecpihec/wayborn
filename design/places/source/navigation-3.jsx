<Frame name="3 · Goals on the Map" x={900} w={390} h={844} bg="#111C33" rounded={44} overflow="hidden">
  <Rectangle name="Map" w={390} h={844} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "73d53cc444b0badcbdceb96756334e211e40097d"
    }
  ]} />
  <Frame name="Goals" x={16} y={126} flex="row" h={44} gap={8} items="center" py={0} px={14} bg="#141E38" rounded={22}>
    <Icon name="lucide:flag" size={18} color="#FFCE51" />
    <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Goals</Text>
    <Frame name="Ready to collect" flex="row" w={24} h={22} justify="center" items="center" bg="#FFCE51" rounded={11}>
      <Text color="#141821" size={13} weight={800} lineHeight={17}>1</Text>
    </Frame>
  </Frame>
  <Frame name="Tab bar" x={12} y={746} flex="row" w={366} h={66} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={33}>
    <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:map" size={22} color="#88EDC0" />
      <Text color="#88EDC0" size={12} weight="bold">Map</Text>
    </Frame>
    <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
      <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
    </Frame>
    <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
      <Text color="#B8C9DD" size={12} weight="bold">Frontier</Text>
    </Frame>
    <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:shield" size={22} color="#B8C9DD" />
      <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
    </Frame>
    <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:user" size={22} color="#B8C9DD" />
      <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
    </Frame>
  </Frame>
</Frame>