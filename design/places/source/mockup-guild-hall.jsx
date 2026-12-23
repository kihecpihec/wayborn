<Frame name="Guild · The guild hall" x={1800} w={390} h={844} bg="#2A1722" rounded={44} overflow="hidden">
  <Rectangle name="Guild hall scene" w={390} h={480} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "59cafb4aa08162c4867ca78aae82be14299a3abc"
    }
  ]} />
  <Rectangle name="Member" x={83} y={288} w={63} h={78} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "3639622816b2fa25857110b28b461d8b7569ba75"
    }
  ]} />
  <Rectangle name="Member" x={164} y={288} w={63} h={78} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "3a7fc824d5ceb74c7bab6dcd08f7651db1b3499f"
    }
  ]} />
  <Rectangle name="Member" x={245} y={288} w={63} h={78} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "e3877167ad6bf3609c967922d45af54c038ac3ee"
    }
  ]} />
  <Rectangle name="Member" x={83} y={374} w={63} h={78} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "138bbd1e0f7d939b5bf993a2e6ed115726731e8d"
    }
  ]} />
  <Rectangle name="You" x={164} y={374} w={63} h={78} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
    }
  ]} />
  <Rectangle name="Member" x={245} y={374} w={63} h={78} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "0309893ab1d81d595bc5626ffd7c5cce2c76c6b0"
    }
  ]} />
  <Frame name="Status bar" w={390} h={54}>
    <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
    <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
    <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
      <Icon name="ph:cell-signal-full-fill" size={17} color="#F9FAFF" />
      <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
      <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
    </Frame>
  </Frame>
  <Frame name="Header" x={20} y={56} flex="row" w={350} h={44} justify="between" items="center">
    <Text color="#F9FAFF" size={32} font="Pixelify Sans" weight={600} lineHeight={40}>Heron</Text>
    <Frame name="More" flex="row" w={44} h={44} justify="center" items="center" bg="#2A1722" rounded={22}>
      <Icon name="lucide:ellipsis" size={22} color="#F9FAFF" />
    </Frame>
  </Frame>
  <Frame name="Stats" x={20} y={478} flex="row" w={350} h={46} justify="between" items="center">
    <Frame name="Members" flex="col" w={116} gap={2} items="center">
      <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>6</Text>
      <Text color="#DDC2CC" size={13} weight={600} lineHeight={17}>Members</Text>
    </Frame>
    <Frame name="Guild territory" flex="col" w={116} gap={2} items="center">
      <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>7.1 ha</Text>
      <Text color="#DDC2CC" size={13} weight={600} lineHeight={17}>Guild territory</Text>
    </Frame>
    <Frame name="You hold" flex="col" w={116} gap={2} items="center">
      <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>1.3 ha</Text>
      <Text color="#DDC2CC" size={13} weight={600} lineHeight={17}>You hold</Text>
    </Frame>
  </Frame>
  <Frame name="Frontier button" x={20} y={536} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
    <Icon name="lucide:mountain" size={20} color="#141821" />
    <Text color="#141821" size={17} weight="bold" lineHeight={22}>Go to Frontier</Text>
  </Frame>
  <Frame name="Join requests" x={20} y={592} flex="row" w={350} h={50} justify="between" items="center">
    <Frame name="Label" flex="row" gap={14} items="center">
      <Icon name="lucide:user-plus" size={22} color="#FFD9B0" />
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Join requests</Text>
    </Frame>
    <Frame name="Value" flex="row" gap={8} items="center">
      <Text color="#DDC2CC" weight={600} lineHeight={18}>1</Text>
      <Icon name="lucide:chevron-right" size={18} color="#DDC2CC" />
    </Frame>
  </Frame>
  <Rectangle name="Rule" x={56} y={642} w={314} h={1} bg="#54303F" />
  <Frame name="Members" x={20} y={643} flex="row" w={350} h={50} justify="between" items="center">
    <Frame name="Label" flex="row" gap={14} items="center">
      <Icon name="lucide:users" size={22} color="#FFD9B0" />
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Members</Text>
    </Frame>
    <Frame name="Value" flex="row" gap={8} items="center">
      <Text color="#DDC2CC" weight={600} lineHeight={18}>6</Text>
      <Icon name="lucide:chevron-right" size={18} color="#DDC2CC" />
    </Frame>
  </Frame>
  <Rectangle name="Rule" x={56} y={693} w={314} h={1} bg="#54303F" />
  <Frame name="Guild territory" x={20} y={694} flex="row" w={350} h={50} justify="between" items="center">
    <Frame name="Label" flex="row" gap={14} items="center">
      <Icon name="lucide:map" size={22} color="#FFD9B0" />
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Guild territory</Text>
    </Frame>
    <Frame name="Value" flex="row" gap={8} items="center">
      <Text color="#DDC2CC" weight={600} lineHeight={18}>Revealed only</Text>
      <Icon name="lucide:chevron-right" size={18} color="#DDC2CC" />
    </Frame>
  </Frame>
  <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
    <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:map" size={22} color="#B8C9DD" />
      <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
    </Frame>
    <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
      <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
    </Frame>
    <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:shield" size={22} color="#88EDC0" />
      <Text color="#88EDC0" size={12} weight="bold">Guild</Text>
    </Frame>
    <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:flag" size={22} color="#B8C9DD" />
      <Text color="#B8C9DD" size={12} weight="bold">Goals</Text>
    </Frame>
    <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
      <Icon name="lucide:user" size={22} color="#B8C9DD" />
      <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
    </Frame>
  </Frame>
  <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
</Frame>