<Frame name="A · Journal" flex="row" gap={60}>
  <Frame name="01 · Journal" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Campfire" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ecc755264e5445a06ac8b2dc749c156a2d9a3874"
      }
    ]} />
    <Rectangle name="Adventure in the stars" y={132} w={390} h={222} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f019b63c2bd85154081c40ad36f0b53719f68e4e"
      }
    ]} />
    <Rectangle name="Your character" x={79} y={411} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Comet" x={263} y={438} w={54} h={52} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
      }
    ]} />
    <Frame name="Header" x={20} y={54} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Friends" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:users" size={20} color="#F9FAFF" />
        </Frame>
        <Frame name="Inbox" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:bell" size={20} color="#F9FAFF" />
          <Rectangle name="Unread" x={30} y={8} w={9} h={9} bg="#FFCE51" rounded={5} />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="Journal" flex="row" w={172} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={172} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Older" x={20} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-left" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={520} flex="row" w={390} h={27} justify="center">
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Morning walk</Text>
    </Frame>
    <Frame name="Line" y={549} flex="row" w={390} h={18} justify="center">
      <Text color="#C9BCD6" weight={600} lineHeight={18}>Today, 8:12</Text>
    </Frame>
    <Frame name="Newer" x={326} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22} opacity={0.4}>
      <Icon name="lucide:chevron-right" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Totals" x={20} y={578} flex="row" w={350} h={46}>
      <Frame name="Distance" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>3.2 km</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Distance</Text>
      </Frame>
      <Frame name="Active time" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>42 min</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Active time</Text>
      </Frame>
      <Frame name="Earned" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#FFCE51" size={19} weight={800} lineHeight={25}>+760 XP</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Earned</Text>
      </Frame>
    </Frame>
    <Frame name="Open adventure" x={20} y={634} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Open adventure</Text>
    </Frame>
    <Frame name="All adventures" x={20} y={692} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:book-open" size={21} color="#FFC98A" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>All adventures</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>48</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
  <Frame name="02 · An older adventure" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Campfire" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ecc755264e5445a06ac8b2dc749c156a2d9a3874"
      }
    ]} />
    <Rectangle name="Adventure in the stars" y={132} w={390} h={222} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "8b88a086ceedbf2efdd62304e426361bf81737fd"
      }
    ]} />
    <Rectangle name="Your character" x={79} y={411} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Comet" x={263} y={438} w={54} h={52} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
      }
    ]} />
    <Frame name="Header" x={20} y={54} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Friends" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:users" size={20} color="#F9FAFF" />
        </Frame>
        <Frame name="Inbox" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:bell" size={20} color="#F9FAFF" />
          <Rectangle name="Unread" x={30} y={8} w={9} h={9} bg="#FFCE51" rounded={5} />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="Journal" flex="row" w={172} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={172} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Older" x={20} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-left" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={520} flex="row" w={390} h={27} justify="center">
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Tuesday run</Text>
    </Frame>
    <Frame name="Line" y={549} flex="row" w={390} h={18} justify="center">
      <Text color="#C9BCD6" weight={600} lineHeight={18}>22 December, 17:40</Text>
    </Frame>
    <Frame name="Newer" x={326} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-right" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Totals" x={20} y={578} flex="row" w={350} h={46}>
      <Frame name="Distance" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>4.2 km</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Distance</Text>
      </Frame>
      <Frame name="Active time" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>32 min</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Active time</Text>
      </Frame>
      <Frame name="Earned" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#FFCE51" size={19} weight={800} lineHeight={25}>+240 XP</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Earned</Text>
      </Frame>
    </Frame>
    <Frame name="Open adventure" x={20} y={634} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Open adventure</Text>
    </Frame>
    <Frame name="All adventures" x={20} y={692} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:book-open" size={21} color="#FFC98A" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>All adventures</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>48</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
  <Frame name="03 · Waiting to sync" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Campfire" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ecc755264e5445a06ac8b2dc749c156a2d9a3874"
      }
    ]} />
    <Rectangle name="Adventure in the stars" y={132} w={390} h={222} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b5b8cceb99df3f66daf19988b72b2bd25188a1f1"
      }
    ]} />
    <Rectangle name="Your character" x={79} y={411} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Comet" x={263} y={438} w={54} h={52} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
      }
    ]} />
    <Frame name="Header" x={20} y={54} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Friends" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:users" size={20} color="#F9FAFF" />
        </Frame>
        <Frame name="Inbox" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:bell" size={20} color="#F9FAFF" />
          <Rectangle name="Unread" x={30} y={8} w={9} h={9} bg="#FFCE51" rounded={5} />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="Journal" flex="row" w={172} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={172} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Older" x={20} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-left" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={520} flex="row" w={390} h={27} justify="center">
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Morning walk</Text>
    </Frame>
    <Frame name="Line" y={549} flex="row" w={390} h={18} justify="center">
      <Text color="#C9BCD6" weight={600} lineHeight={18}>Saved on this device</Text>
    </Frame>
    <Frame name="Newer" x={326} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22} opacity={0.4}>
      <Icon name="lucide:chevron-right" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Totals" x={20} y={578} flex="row" w={350} h={46}>
      <Frame name="Distance" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>2.1 km</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Distance</Text>
      </Frame>
      <Frame name="Active time" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>24 min</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Active time</Text>
      </Frame>
      <Frame name="After sync" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#FFCE51" size={19} weight={800} lineHeight={25}>Pending</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>After sync</Text>
      </Frame>
    </Frame>
    <Frame name="Sync now" x={20} y={634} flex="row" w={220} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:refresh-cw" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Sync now</Text>
    </Frame>
    <Frame name="Open" x={250} y={634} flex="row" w={120} h={50} gap={10} justify="center" items="center" bg="#5A4A6A" rounded={14}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Open</Text>
    </Frame>
    <Frame name="All adventures" x={20} y={692} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:book-open" size={21} color="#FFC98A" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>All adventures</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>48</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
  <Frame name="04 · Not accepted" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Campfire" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ecc755264e5445a06ac8b2dc749c156a2d9a3874"
      }
    ]} />
    <Rectangle name="Adventure in the stars" y={132} w={390} h={222} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9feb32bd146076f58849fbe48d1439885f76eef4"
      }
    ]} />
    <Rectangle name="Your character" x={79} y={411} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Comet" x={263} y={438} w={54} h={52} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
      }
    ]} />
    <Frame name="Header" x={20} y={54} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Friends" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:users" size={20} color="#F9FAFF" />
        </Frame>
        <Frame name="Inbox" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:bell" size={20} color="#F9FAFF" />
          <Rectangle name="Unread" x={30} y={8} w={9} h={9} bg="#FFCE51" rounded={5} />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="Journal" flex="row" w={172} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={172} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Older" x={20} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-left" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={520} flex="row" w={390} h={27} justify="center">
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Sunday walk</Text>
    </Frame>
    <Frame name="Line" y={549} flex="row" w={390} h={18} justify="center">
      <Text color="#C9BCD6" weight={600} lineHeight={18}>20 December, 11:05</Text>
    </Frame>
    <Frame name="Newer" x={326} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-right" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Totals" x={20} y={578} flex="row" w={350} h={46}>
      <Frame name="Distance" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>1.4 km</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Distance</Text>
      </Frame>
      <Frame name="Active time" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>9 min</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Active time</Text>
      </Frame>
      <Frame name="Not accepted" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#FFB3A7" size={19} weight={800} lineHeight={25}>–</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Not accepted</Text>
      </Frame>
    </Frame>
    <Frame name="Open adventure" x={20} y={634} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Open adventure</Text>
    </Frame>
    <Frame name="All adventures" x={20} y={692} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:book-open" size={21} color="#FFC98A" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>All adventures</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>48</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
  <Frame name="05 · From another phone" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Campfire" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ecc755264e5445a06ac8b2dc749c156a2d9a3874"
      }
    ]} />
    <Rectangle name="Your character" x={79} y={411} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Comet" x={263} y={438} w={54} h={52} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
      }
    ]} />
    <Rectangle name="Captured zone" x={108} y={180} w={174} h={102} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "d0cbfb4b0ba46a1ef0a20037f39e3d0c2e48c26b"
      }
    ]} />
    <Frame name="Header" x={20} y={54} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Friends" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:users" size={20} color="#F9FAFF" />
        </Frame>
        <Frame name="Inbox" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:bell" size={20} color="#F9FAFF" />
          <Rectangle name="Unread" x={30} y={8} w={9} h={9} bg="#FFCE51" rounded={5} />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="Journal" flex="row" w={172} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={172} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Older" x={20} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-left" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={520} flex="row" w={390} h={27} justify="center">
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Saturday ride</Text>
    </Frame>
    <Frame name="Line" y={549} flex="row" w={390} h={18} justify="center">
      <Text color="#C9BCD6" weight={600} lineHeight={18}>19 December, 15:20</Text>
    </Frame>
    <Frame name="Newer" x={326} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-right" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Totals" x={20} y={578} flex="row" w={350} h={46}>
      <Frame name="Distance" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>11.7 km</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Distance</Text>
      </Frame>
      <Frame name="Active time" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>48 min</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Active time</Text>
      </Frame>
      <Frame name="Earned" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#FFCE51" size={19} weight={800} lineHeight={25}>+315 XP</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Earned</Text>
      </Frame>
    </Frame>
    <Frame name="Open adventure" x={20} y={634} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Open adventure</Text>
    </Frame>
    <Frame name="All adventures" x={20} y={692} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:book-open" size={21} color="#FFC98A" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>All adventures</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>48</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
  <Frame name="06 · All adventures" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} items="center">
      <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
        <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
      </Frame>
      <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>All adventures</Text>
    </Frame>
    <Frame name="Today" x={20} y={116} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>Today</Text>
      <Frame name="Sync now" flex="row" h={44} items="center">
        <Text color="#FFCE51" size={15} weight="bold" lineHeight={20}>Sync now</Text>
      </Frame>
    </Frame>
    <Frame name="Morning walk" x={20} y={160} flex="row" w={350} h={64} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Rectangle name="Mode" w={40} h={40} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Morning walk</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>2.1 km  ·  24 min</Text>
        </Frame>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#FFCE51" size={15} weight="bold" lineHeight={20}>Pending</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={74} y={225} w={296} h={1} bg="#40344E" />
    <Frame name="Message" x={20} y={240} flex="row" w={350} h={64} gap={14} items="center" py={0} px={16} bg="#2E2438" rounded={14}>
      <Icon name="lucide:cloud-upload" size={21} color="#FFC98A" />
      <Frame name="Text" flex="col">
        <Text color="#F9FAFF" weight={600} lineHeight={18}>Saved on this device.</Text>
        <Text color="#F9FAFF" weight={600} lineHeight={18}>Rewards appear after sync.</Text>
      </Frame>
    </Frame>
    <Text x={20} y={332} color="#F9FAFF" size={19} weight={800} lineHeight={25}>Earlier</Text>
    <Frame name="Tuesday run" x={20} y={364} flex="row" w={350} h={64} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Rectangle name="Mode" w={40} h={40} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "ff1b872750e065564a13b821b95367eb78705288"
          }
        ]} />
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Tuesday run</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>4.2 km  ·  32 min</Text>
        </Frame>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#88EDC0" size={15} weight="bold" lineHeight={20}>+240 XP</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={74} y={429} w={296} h={1} bg="#40344E" />
    <Frame name="Monday walk" x={20} y={430} flex="row" w={350} h={64} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Rectangle name="Mode" w={40} h={40} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Monday walk</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>3.2 km  ·  42 min</Text>
        </Frame>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#88EDC0" size={15} weight="bold" lineHeight={20}>+760 XP</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={74} y={495} w={296} h={1} bg="#40344E" />
    <Frame name="Sunday walk" x={20} y={496} flex="row" w={350} h={64} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Rectangle name="Mode" w={40} h={40} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
          }
        ]} />
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Sunday walk</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>1.4 km  ·  9 min</Text>
        </Frame>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#FFB3A7" size={15} weight="bold" lineHeight={20}>Not accepted</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={74} y={561} w={296} h={1} bg="#40344E" />
    <Frame name="Saturday ride" x={20} y={562} flex="row" w={350} h={64} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Rectangle name="Mode" w={40} h={40} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "a1476d84d3b2b4c811f257c7a6102703a93dfc9d"
          }
        ]} />
        <Frame name="Text" flex="col" gap={2}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Saturday ride</Text>
          <Text color="#C9BCD6" weight={600} lineHeight={18}>11.7 km  ·  48 min</Text>
        </Frame>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#88EDC0" size={15} weight="bold" lineHeight={20}>+315 XP</Text>
        <Icon name="lucide:chevron-right" size={18} color="#C9BCD6" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={74} y={627} w={296} h={1} bg="#40344E" />
    <Frame name="Private" x={20} y={650} flex="row" w={350} h={24} gap={9} items="center">
      <Icon name="lucide:lock" size={16} color="#C9BCD6" />
      <Text color="#C9BCD6" size={15} weight={600} lineHeight={20}>Private journal</Text>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
  <Frame name="07 · First evening" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Unlit campfire" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "02d4f594e0f0a17a9235eb32a6f3574aca177e0d"
      }
    ]} />
    <Rectangle name="Your character" x={79} y={411} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Frame name="Header" x={20} y={54} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Friends" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:users" size={20} color="#F9FAFF" />
        </Frame>
        <Frame name="Inbox" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:bell" size={20} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="Journal" flex="row" w={172} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={172} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Title" y={532} flex="row" w={390} h={38} justify="center">
      <Text color="#F9FAFF" size={29} font="Pixelify Sans" weight={600}>No adventures yet</Text>
    </Frame>
    <Frame name="Line" y={580} flex="row" w={390} h={20} justify="center">
      <Text color="#C9BCD6" size={15} weight={600} lineHeight={20}>Start on the map. Every saved</Text>
    </Frame>
    <Frame name="Line" y={601} flex="row" w={390} h={20} justify="center">
      <Text color="#C9BCD6" size={15} weight={600} lineHeight={20}>adventure will appear here.</Text>
    </Frame>
    <Frame name="Go to map" x={20} y={652} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:map" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Go to map</Text>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
  <Frame name="08 · Interrupted adventure" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Campfire" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ecc755264e5445a06ac8b2dc749c156a2d9a3874"
      }
    ]} />
    <Rectangle name="Adventure in the stars" y={132} w={390} h={222} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f019b63c2bd85154081c40ad36f0b53719f68e4e"
      }
    ]} />
    <Rectangle name="Your character" x={79} y={411} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Comet" x={263} y={438} w={54} h={52} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
      }
    ]} />
    <Frame name="Header" x={20} y={54} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Friends" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:users" size={20} color="#F9FAFF" />
        </Frame>
        <Frame name="Inbox" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:bell" size={20} color="#F9FAFF" />
          <Rectangle name="Unread" x={30} y={8} w={9} h={9} bg="#FFCE51" rounded={5} />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="Journal" flex="row" w={172} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={172} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Older" x={20} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-left" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={520} flex="row" w={390} h={27} justify="center">
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Morning walk</Text>
    </Frame>
    <Frame name="Line" y={549} flex="row" w={390} h={18} justify="center">
      <Text color="#C9BCD6" weight={600} lineHeight={18}>Today, 8:12</Text>
    </Frame>
    <Frame name="Newer" x={326} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22} opacity={0.4}>
      <Icon name="lucide:chevron-right" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Totals" x={20} y={578} flex="row" w={350} h={46}>
      <Frame name="Distance" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>3.2 km</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Distance</Text>
      </Frame>
      <Frame name="Active time" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>42 min</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Active time</Text>
      </Frame>
      <Frame name="Earned" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#FFCE51" size={19} weight={800} lineHeight={25}>+760 XP</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Earned</Text>
      </Frame>
    </Frame>
    <Frame name="Interrupted" x={20} y={634} w={350} h={104} bg="#2E2438" rounded={16}>
      <Icon name="lucide:triangle-alert" size={21} color="#FFCE51" />
      <Text x={48} y={16} color="#F9FAFF" size={16} weight={800} lineHeight={21}>An adventure was interrupted</Text>
      <Text x={48} y={46} color="#C9BCD6" weight={600} lineHeight={18}>Finish and save it or</Text>
      <Text x={48} y={66} color="#C9BCD6" weight={600} lineHeight={18}>discard it on the Map.</Text>
      <Frame name="Map" x={250} y={46} flex="row" w={88} h={44} justify="center" items="center" bg="#FFCE51" rounded={12}>
        <Text color="#141821" size={15} weight={800} lineHeight={20}>Map</Text>
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
  <Frame name="09 · During an adventure" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Campfire" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ecc755264e5445a06ac8b2dc749c156a2d9a3874"
      }
    ]} />
    <Rectangle name="Adventure in the stars" y={132} w={390} h={222} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f019b63c2bd85154081c40ad36f0b53719f68e4e"
      }
    ]} />
    <Rectangle name="Your character" x={79} y={411} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Comet" x={263} y={438} w={54} h={52} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
      }
    ]} />
    <Frame name="Header" x={20} y={54} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Friends" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:users" size={20} color="#F9FAFF" />
        </Frame>
        <Frame name="Inbox" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:bell" size={20} color="#F9FAFF" />
          <Rectangle name="Unread" x={30} y={8} w={9} h={9} bg="#FFCE51" rounded={5} />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={44} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="Journal" flex="row" w={172} h={38} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={172} h={38} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={15} weight="bold" lineHeight={20}>Friends</Text>
      </Frame>
    </Frame>
    <Frame name="Older" x={20} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22}>
      <Icon name="lucide:chevron-left" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Line" y={520} flex="row" w={390} h={27} justify="center">
      <Text color="#F9FAFF" size={21} weight={800} lineHeight={27}>Morning walk</Text>
    </Frame>
    <Frame name="Line" y={549} flex="row" w={390} h={18} justify="center">
      <Text color="#C9BCD6" weight={600} lineHeight={18}>Today, 8:12</Text>
    </Frame>
    <Frame name="Newer" x={326} y={522} flex="row" w={44} h={44} justify="center" items="center" bg="#2E2438" rounded={22} opacity={0.4}>
      <Icon name="lucide:chevron-right" size={22} color="#F9FAFF" />
    </Frame>
    <Frame name="Totals" x={20} y={578} flex="row" w={350} h={46}>
      <Frame name="Distance" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>3.2 km</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Distance</Text>
      </Frame>
      <Frame name="Active time" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>42 min</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Active time</Text>
      </Frame>
      <Frame name="Earned" flex="col" h={46} w={116} gap={1} items="center">
        <Text color="#FFCE51" size={19} weight={800} lineHeight={25}>+760 XP</Text>
        <Text color="#C9BCD6" size={13} weight={600} lineHeight={17}>Earned</Text>
      </Frame>
    </Frame>
    <Frame name="Open adventure" x={20} y={630} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Open adventure</Text>
    </Frame>
    <Frame name="Adventure banner" x={12} y={686} flex="row" w={366} h={60} justify="between" items="center" py={0} px={16} bg="#3B5272" rounded={16}>
      <Frame name="Recording" flex="row" gap={13} items="center">
        <Icon name="lucide:activity" size={22} color="#88EDC0" />
        <Frame name="Text" flex="col">
          <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Recording  ·  Walk</Text>
          <Text color="#D6E1F0" size={13} weight={600} lineHeight={17}>2.10 km  ·  24:08</Text>
        </Frame>
      </Frame>
      <Text color="#88EDC0" size={15} weight={800} lineHeight={20}>Return</Text>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
  <Frame name="10 · Large text" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Frame name="Scene" w={390} h={372} bg="#1A1422" overflow="hidden">
      <Rectangle name="Campfire" y={-144} w={390} h={516} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "ecc755264e5445a06ac8b2dc749c156a2d9a3874"
        }
      ]} />
      <Rectangle name="Your character" x={79} y={267} w={63} h={78} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
        }
      ]} />
      <Rectangle name="Comet" x={263} y={294} w={54} h={52} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
        }
      ]} />
    </Frame>
    <Rectangle name="Sky" w={390} h={160} bg="#0F1024" opacity={0.6} />
    <Frame name="Header" x={20} y={54} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#F9FAFF" size={32} weight={800} lineHeight={42}>Activity</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Friends" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:users" size={20} color="#F9FAFF" />
        </Frame>
        <Frame name="Inbox" w={44} h={44} bg="#2E2438" rounded={22}>
          <Icon name="lucide:bell" size={20} color="#F9FAFF" />
          <Rectangle name="Unread" x={30} y={8} w={9} h={9} bg="#FFCE51" rounded={5} />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={104} flex="row" w={350} h={52} items="center" p={3} bg="#2E2438" rounded={14}>
      <Frame name="Journal" flex="row" w={172} h={46} justify="center" items="center" bg="#5A4A6A" rounded={11}>
        <Text color="#F9FAFF" size={21} weight="bold" lineHeight={27}>Journal</Text>
      </Frame>
      <Frame name="Friends" flex="row" w={172} h={46} justify="center" items="center" bg="#2E2438" rounded={11}>
        <Text color="#C9BCD6" size={21} weight="bold" lineHeight={27}>Friends</Text>
      </Frame>
    </Frame>
    <Text x={20} y={384} color="#F9FAFF" size={29} weight={800} lineHeight={38}>Morning walk</Text>
    <Text x={20} y={426} color="#C9BCD6" size={20} weight={600} lineHeight={26}>Today, 8:12</Text>
    <Frame name="Distance" x={20} y={468} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#C9BCD6" size={20} weight={600} lineHeight={26}>Distance</Text>
      <Text color="#F9FAFF" size={23} weight={800} lineHeight={30}>3.2 km</Text>
    </Frame>
    <Frame name="Active time" x={20} y={514} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#C9BCD6" size={20} weight={600} lineHeight={26}>Active time</Text>
      <Text color="#F9FAFF" size={23} weight={800} lineHeight={30}>42 min</Text>
    </Frame>
    <Frame name="Earned" x={20} y={560} flex="row" w={350} h={44} justify="between" items="center">
      <Text color="#C9BCD6" size={20} weight={600} lineHeight={26}>Earned</Text>
      <Text color="#FFCE51" size={23} weight={800} lineHeight={30}>+760 XP</Text>
    </Frame>
    <Frame name="Open adventure" x={20} y={618} flex="row" w={350} h={60} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Text color="#141821" size={21} weight={800} lineHeight={27}>Open adventure</Text>
    </Frame>
    <Frame name="Older and newer" x={20} y={688} flex="row" w={350} h={54} gap={10}>
      <Frame name="Older" flex="row" w={170} h={54} gap={8} justify="center" items="center" bg="#2E2438" rounded={14}>
        <Icon name="lucide:chevron-left" size={24} color="#F9FAFF" />
        <Text color="#F9FAFF" size={21} weight="bold" lineHeight={27}>Older</Text>
      </Frame>
      <Frame name="Newer" flex="row" w={170} h={54} gap={8} justify="center" items="center" bg="#2E2438" rounded={14} opacity={0.4}>
        <Text color="#F9FAFF" size={21} weight="bold" lineHeight={27}>Newer</Text>
        <Icon name="lucide:chevron-right" size={24} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#F9FAFF" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#F9FAFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#F9FAFF" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Activity</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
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
</Frame>