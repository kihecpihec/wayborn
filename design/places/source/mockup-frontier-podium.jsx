<Frame name="Frontier · The summit podium" y={1000} w={390} h={844} bg="#232B4B" rounded={44} overflow="hidden">
  <Rectangle name="Summit scene" x={-1} y={-2} w={392} h={848} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "67b68132460ee530fd990a36fc5514070a5472dd"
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
  <Frame name="Header" x={12} y={56} flex="row" w={366} h={44} justify="between" items="center">
    <Frame name="Back and title" flex="row" items="center">
      <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
        <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={25} weight={900} italic lineHeight={33}>FRONTIER</Text>
    </Frame>
    <Frame name="Info" flex="row" w={44} h={44} justify="center" items="center">
      <Icon name="lucide:info" size={22} color="#F9FAFF" />
    </Frame>
  </Frame>
  <Frame name="Boards" x={12} y={100} flex="row" w={366} h={44} justify="between">
    <Frame name="Local" flex="col" h={44} w={88} gap={5} justify="center" items="center">
      <Text color="#88EDC0" size={15} weight="bold" lineHeight={20}>Local</Text>
      <Rectangle name="Underline" w={52} h={3} bg="#88EDC0" rounded={2} />
    </Frame>
    <Frame name="National" flex="col" h={44} w={88} gap={5} justify="center" items="center">
      <Text color="#E3E8F6" size={15} weight="bold" lineHeight={20}>National</Text>
      <Rectangle name="Underline" w={52} h={3} bg="#88EDC000" rounded={2} />
    </Frame>
    <Frame name="League" flex="col" h={44} w={88} gap={5} justify="center" items="center">
      <Text color="#E3E8F6" size={15} weight="bold" lineHeight={20}>League</Text>
      <Rectangle name="Underline" w={52} h={3} bg="#88EDC000" rounded={2} />
    </Frame>
    <Frame name="Guilds" flex="col" h={44} w={88} gap={5} justify="center" items="center">
      <Text color="#E3E8F6" size={15} weight="bold" lineHeight={20}>Guilds</Text>
      <Rectangle name="Underline" w={52} h={3} bg="#88EDC000" rounded={2} />
    </Frame>
  </Frame>
  <Frame name="Place" x={20} y={150} flex="col" gap={2}>
    <Frame name="City" flex="row" gap={5} items="center">
      <Text color="#F9FAFF" size={20} weight={800} lineHeight={26}>Maribor</Text>
      <Icon name="lucide:chevron-down" size={18} color="#F9FAFF" />
    </Frame>
    <Text color="#F9FAFF" size={13} weight={600} lineHeight={17}>Round 3 of 8</Text>
    <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>6d 4h left</Text>
  </Frame>
  <Frame name="Activity filter" x={226} y={152} flex="row" w={148} h={44} gap={7} justify="center" items="center" bg="#1A2036CC" rounded={22}>
    <Icon name="lucide:footprints" size={17} color="#F9FAFF" />
    <Text color="#F9FAFF" weight="bold" lineHeight={18}>All activities</Text>
    <Icon name="lucide:chevron-down" size={15} color="#F9FAFF" />
  </Frame>
  <Icon name="lucide:crown" size={30} color="#FFCE51" />
  <Rectangle name="Luka" x={29} y={256} w={84} h={104} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "3639622816b2fa25857110b28b461d8b7569ba75"
    }
  ]} />
  <Rectangle name="Maja" x={153} y={216} w={84} h={104} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "9faa7d2438d1153a9ab28871c76831b4a63aa39b"
    }
  ]} />
  <Rectangle name="Tine" x={277} y={280} w={84} h={104} fills={[
    {
      type: "IMAGE",
      visible: true,
      opacity: 1,
      color: { r: 0, g: 0, b: 0, a: 1 },
      imageScaleMode: "FILL",
      imageHash: "138bbd1e0f7d939b5bf993a2e6ed115726731e8d"
    }
  ]} />
  <Frame name="Podium 2" x={13} y={384} flex="col" h={92} w={116} items="center">
    <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#C6DEFF" rounded={8}>
      <Text color="#141821" size={18} weight={900} italic lineHeight={23}>2</Text>
    </Frame>
    <Frame name="Plate" flex="col" items="center" pt={6}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Luka</Text>
      <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>71 pts</Text>
    </Frame>
  </Frame>
  <Frame name="Podium 1" x={137} y={350} flex="col" h={92} w={116} items="center">
    <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFCE51" rounded={8}>
      <Text color="#141821" size={18} weight={900} italic lineHeight={23}>1</Text>
    </Frame>
    <Frame name="Plate" flex="col" items="center" pt={6}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Maja</Text>
      <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>84 pts</Text>
    </Frame>
  </Frame>
  <Frame name="Podium 3" x={261} y={402} flex="col" h={92} w={116} items="center">
    <Frame name="Rank" flex="row" w={34} h={30} justify="center" items="center" bg="#FFA579" rounded={8}>
      <Text color="#141821" size={18} weight={900} italic lineHeight={23}>3</Text>
    </Frame>
    <Frame name="Plate" flex="col" items="center" pt={6}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Tine</Text>
      <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>66 pts</Text>
    </Frame>
  </Frame>
  <Frame name="Your place" x={16} y={494} w={358} h={76} bg="#88EDC0" rounded={14}>
    <Text x={18} y={14} color="#141821" size={26} weight={900} italic lineHeight={34}>4</Text>
    <Rectangle name="You" x={48} y={8} w={40} h={46} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9a537b9c1f67cfb3d3443a1c9eef465683b390ee"
      }
    ]} />
    <Frame name="Text" x={102} y={11} flex="col">
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Trailkeeper</Text>
      <Text color="#141821" size={13} weight={600} lineHeight={17}>5 pts to take 3rd</Text>
    </Frame>
    <Frame name="Points" x={270} y={13} flex="row" w={74} h={34} gap={4} justify="end" items="center">
      <Text color="#141821" size={26} weight={900} italic lineHeight={34}>62</Text>
      <Text color="#141821" size={13} weight={800} lineHeight={17}>pts</Text>
    </Frame>
    <Rectangle name="Track" x={14} y={60} w={330} h={6} bg="#5FBF94" rounded={3} />
    <Rectangle name="Progress" x={14} y={60} w={305} h={6} bg="#141821" rounded={3} />
  </Frame>
  <Frame name="Nika" x={16} y={574} w={358} h={56}>
    <Frame name="Rank" flex="row" w={34} h={56} justify="center" items="center">
      <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>5</Text>
    </Frame>
    <Rectangle name="Ledge" x={44} y={52} w={54} h={4} bg="#EEF4FF" />
    <Rectangle name="Rule" x={98} y={53} w={260} h={1} bg="#4A5884" />
    <Rectangle name="Climber" x={51} y={6} w={40} h={46} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "aacddb202ed60d28eea8ab4888f5c1da04ce68cf"
      }
    ]} />
    <Frame name="Line" x={112} flex="row" w={246} h={52} justify="between" items="center">
      <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Nika</Text>
      <Frame name="Points" flex="row" gap={8} items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>58 pts</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
      </Frame>
    </Frame>
  </Frame>
  <Frame name="Jan" x={16} y={632} w={358} h={56}>
    <Frame name="Rank" flex="row" w={34} h={56} justify="center" items="center">
      <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>6</Text>
    </Frame>
    <Rectangle name="Ledge" x={44} y={52} w={54} h={4} bg="#EEF4FF" />
    <Rectangle name="Rule" x={98} y={53} w={260} h={1} bg="#4A5884" />
    <Rectangle name="Climber" x={51} y={6} w={40} h={46} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "6ca986211e3b83b0b78c2f5ac25eb09fa570dcb4"
      }
    ]} />
    <Frame name="Line" x={112} flex="row" w={246} h={52} justify="between" items="center">
      <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Jan</Text>
      <Frame name="Points" flex="row" gap={8} items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>54 pts</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
      </Frame>
    </Frame>
  </Frame>
  <Frame name="Eva" x={16} y={690} w={358} h={56}>
    <Frame name="Rank" flex="row" w={34} h={56} justify="center" items="center">
      <Text color="#C6D3EE" size={17} weight={800} lineHeight={22}>7</Text>
    </Frame>
    <Rectangle name="Ledge" x={44} y={52} w={54} h={4} bg="#EEF4FF" />
    <Rectangle name="Rule" x={98} y={53} w={260} h={1} bg="#4A5884" />
    <Rectangle name="Climber" x={51} y={6} w={40} h={46} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "6e77b7b57fbbc5ff7fac316bc7ae881ec7e6e17f"
      }
    ]} />
    <Frame name="Line" x={112} flex="row" w={246} h={52} justify="between" items="center">
      <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Eva</Text>
      <Frame name="Points" flex="row" gap={8} items="center">
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>50 pts</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C6D3EE" />
      </Frame>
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