<Frame name="Style 2 · Out of the fog" x={520} y={2200} flex="row" w={1290} h={844} gap={60}>
  <Frame name="2 Profile" w={390} h={844} bg="#E7EEF5" rounded={44} overflow="hidden">
    <Rectangle name="profile art" y={38} w={390} h={460} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "30e08c58baa255d4d037a5ef75255ed3dc033396"
      }
    ]} />
    <Rectangle name="avatar art" x={196} y={176} w={72} h={120} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "303e4da601b6f4f7d195bfc1de1e35bb6a7d0be3"
      }
    ]} />
    <Frame name="explored" x={20} y={346} flex="col" py={6} px={10} bg="#12203A">
      <Text color="#FFFFFF" size={19} font="Barlow" weight="bold" lineHeight={23}>12.6 ha</Text>
      <Text color="#C9D8E8" size={13} font="Barlow" weight={600} lineHeight={16}>explored</Text>
    </Frame>
    <Frame name="held now" x={262} y={322} flex="col" py={6} px={10} bg="#12203A">
      <Text color="#FFFFFF" size={19} font="Barlow" weight="bold" lineHeight={23}>3.2 ha</Text>
      <Text color="#C9D8E8" size={13} font="Barlow" weight={600} lineHeight={16}>held now</Text>
    </Frame>
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#12203A" size={17} font="Barlow" weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" w={64} h={18} gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#12203A" />
        <Icon name="ph:wifi-high-bold" size={17} color="#12203A" />
        <Icon name="ph:battery-full-fill" size={21} color="#12203A" />
      </Frame>
    </Frame>
    <Frame name="Chip" x={230} y={60} flex="row" w={84} h={44} gap={6} justify="center" items="center" bg="#F7FAFC" stroke="#12203A" strokeWidth={2}>
      <Rectangle name="Coin" w={18} h={18} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
        }
      ]} />
      <Text color="#12203A" size={18} font="Barlow" weight="bold" lineHeight={22}>410</Text>
    </Frame>
    <Frame name="Chip" x={326} y={60} flex="row" w={44} h={44} gap={6} justify="center" items="center" bg="#F7FAFC" stroke="#12203A" strokeWidth={2}>
      <Icon name="pixelarticons:sliders" size={24} color="#12203A" />
    </Frame>
    <Frame name="Player" x={20} y={476} flex="row" w={350} justify="between" items="end">
      <Frame name="Name" flex="col" gap={2}>
        <Text color="#12203A" size={36} font="Pixelify Sans" weight={600} lineHeight={43}>Trailkeeper</Text>
        <Text color="#4F5F7B" size={16} font="Barlow" weight="medium" lineHeight={19}>Walker. 48 adventures so far.</Text>
      </Frame>
    </Frame>
    <Frame name="Belongs to" x={20} y={552} flex="row" w={350} h={44} gap={10} items="center">
      <Rectangle name="Guild emblem" w={30} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f86a1948e4ad83de76fac1ceffd27ac38e06d927"
        }
      ]} />
      <Frame name="Guild" flex="row" grow={1}>
        <Text color="#12203A" size={17} font="Barlow" weight="bold" lineHeight={20}>Heron guild</Text>
      </Frame>
      <Rectangle name="League badge" w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "0df9a6f6e6fb75e806528e29bb7d2389bd2c362f"
        }
      ]} />
      <Frame name="League" flex="row" grow={1}>
        <Text color="#12203A" size={17} font="Barlow" weight="bold" lineHeight={20}>Silver League</Text>
      </Frame>
    </Frame>
    <Frame name="Level" x={20} y={606} flex="col" w={350} gap={5}>
      <Frame name="Words" flex="row" w={350} justify="between" items="end">
        <Text color="#12203A" size={19} font="Barlow" weight="bold" lineHeight={23}>Level 19</Text>
        <Text color="#4F5F7B" size={15} font="Barlow" weight="medium" lineHeight={18}>640 XP to level 20</Text>
      </Frame>
      <Frame name="Bar" w={350} h={12} bg="#F7FAFC" stroke="#12203A" strokeWidth={2}>
        <Rectangle name="Done" w={228} h={12} bg="#12203A" />
      </Frame>
    </Frame>
    <Frame name="Actions" x={20} y={668} flex="row" w={350} h={64} gap={8} items="center">
      <Frame name="Customize" flex="row" w={130} h={50} justify="center" items="center" bg="#12203A">
        <Text color="#FFFFFF" size={18} font="Barlow" weight="bold" lineHeight={22}>Customize</Text>
      </Frame>
      <Frame name="Stats" flex="row" h={50} grow={1} justify="center" items="center" stroke="#12203A" strokeWidth={2}>
        <Text color="#12203A" size={17} font="Barlow" weight="bold" lineHeight={20}>Stats</Text>
      </Frame>
      <Frame name="Collection" flex="row" h={50} grow={1} justify="center" items="center" stroke="#12203A" strokeWidth={2}>
        <Text color="#12203A" size={17} font="Barlow" weight="bold" lineHeight={20}>Collection</Text>
      </Frame>
    </Frame>
    <Frame name="Tab bar" y={752} w={390} h={92} bg="#F7FAFC">
      <Rectangle name="Edge" w={390} h={2} bg="#12203A" />
      <Frame name="Tabs" x={8} y={8} flex="row" w={374} h={52}>
        <Frame name="Map tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:map" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Map</Text>
        </Frame>
        <Frame name="Activity tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:human-run" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Activity</Text>
        </Frame>
        <Frame name="Guild tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:shield" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Guild</Text>
        </Frame>
        <Frame name="Goals tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:flag" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Goals</Text>
        </Frame>
        <Frame name="Profile tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#12203A">
          <Icon name="pixelarticons:user" size={24} color="#F7FAFC" />
          <Text color="#F7FAFC" size={12} font="Barlow" weight="bold" lineHeight={14}>Profile</Text>
        </Frame>
      </Frame>
      <Rectangle name="Home indicator" x={128} y={78} w={134} h={5} bg="#12203A" rounded={3} />
    </Frame>
  </Frame>
  <Frame name="2 Goals" w={390} h={844} bg="#E7EEF5" rounded={44} overflow="hidden">
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#12203A" size={17} font="Barlow" weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" w={64} h={18} gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#12203A" />
        <Icon name="ph:wifi-high-bold" size={17} color="#12203A" />
        <Icon name="ph:battery-full-fill" size={21} color="#12203A" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={62} flex="row" w={350} h={40} justify="between" items="center">
      <Text color="#12203A" size={34} font="Barlow Semi Condensed" weight={800} lineHeight={41}>Goals</Text>
      <Icon name="pixelarticons:clock" size={24} color="#12203A" />
    </Frame>
    <Frame name="Sections" x={20} y={108} flex="row" w={350} h={44} gap={24}>
      <Frame name="Now" flex="col" h={44} gap={3} justify="center">
        <Text color="#12203A" size={18} font="Barlow" weight="bold" lineHeight={22}>Now</Text>
        <Rectangle name="Mark" w="fill" h={4} bg="#12203A" />
      </Frame>
      <Frame name="Mastery" flex="col" h={44} gap={3} justify="center">
        <Text color="#4F5F7B" size={18} font="Barlow" weight="bold" lineHeight={22}>Mastery</Text>
        <Rectangle name="Mark" w="fill" h={4} bg="#E7EEF5" />
      </Frame>
      <Frame name="Trials" flex="col" h={44} gap={3} justify="center">
        <Text color="#4F5F7B" size={18} font="Barlow" weight="bold" lineHeight={22}>Trials</Text>
        <Rectangle name="Mark" w="fill" h={4} bg="#E7EEF5" />
      </Frame>
    </Frame>
    <Frame name="Pinned" y={164} w={390} h={118} bg="#F7FAFC">
      <Frame name="Words" x={20} y={12} flex="row" w={350} justify="between" items="end">
        <Frame name="Title" flex="col">
          <Text color="#12203A" size={22} font="Barlow" weight="bold" lineHeight={26}>Close a valid loop</Text>
          <Text color="#4F5F7B" font="Barlow" weight="medium" lineHeight={17}>Pinned from Loopkeeper, for the Meridian mantle</Text>
        </Frame>
      </Frame>
      <Frame name="Fog lifted" x={20} y={64} w={350} h={42} overflow="hidden">
        <Rectangle name="pinned art" w={350} h={42} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "0070ff00a36640a8b487fb51784c55dcb7ad4786"
          }
        ]} />
      </Frame>
      <Rectangle name="mini art" x={326} y={70} w={26} h={30} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9a537b9c1f67cfb3d3443a1c9eef465683b390ee"
        }
      ]} />
      <Frame name="Count" x={290} y={14} flex="row" w={80} justify="end">
        <Text color="#12203A" size={17} font="Barlow" weight="bold" lineHeight={20}>19 / 20</Text>
      </Frame>
    </Frame>
    <Frame name="Daily" x={20} y={300} flex="col" w={350} gap={14}>
      <Frame name="Head" flex="row" w={350} justify="between" items="end">
        <Text color="#12203A" size={24} font="Barlow Semi Condensed" weight={800} lineHeight={29}>Today</Text>
        <Text color="#4F5F7B" size={15} font="Barlow" weight="medium" lineHeight={18}>6h 12m left</Text>
      </Frame>
      <Frame name="Walk 3 km" w={350} h={70}>
        <Frame name="Words" flex="row" w={350} h={24} gap={8} items="baseline">
          <Text color="#12203A" size={19} font="Barlow" weight="bold" lineHeight={23}>Walk 3 km</Text>
          <Frame name="Reward" flex="row" grow={1}>
            <Text color="#4F5F7B" font="Barlow" weight="medium" lineHeight={17}>40 XP, 10 coins</Text>
          </Frame>
          <Text color="#12203A" size={17} font="Barlow" weight="bold" lineHeight={20}>70%</Text>
        </Frame>
        <Frame name="Fog lifted" y={28} w={350} h={42} overflow="hidden">
          <Rectangle name="walk art" w={350} h={42} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "b627f5d6092e78c7ad4d09752f77557142e51465"
            }
          ]} />
        </Frame>
        <Rectangle name="mini art" x={223} y={34} w={26} h={30} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "9a537b9c1f67cfb3d3443a1c9eef465683b390ee"
          }
        ]} />
      </Frame>
      <Frame name="Explore 20 places" w={350} h={70}>
        <Frame name="Words" flex="row" w={350} h={24} gap={8} items="baseline">
          <Text color="#12203A" size={19} font="Barlow" weight="bold" lineHeight={23}>Explore 20 places</Text>
          <Frame name="Reward" flex="row" grow={1}>
            <Text color="#4F5F7B" font="Barlow" weight="medium" lineHeight={17}>60 XP, 18 coins</Text>
          </Frame>
          <Text color="#12203A" size={17} font="Barlow" weight="bold" lineHeight={20}>15 / 20</Text>
        </Frame>
        <Frame name="Fog lifted" y={28} w={350} h={42} overflow="hidden">
          <Rectangle name="explore art" w={350} h={42} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "c82592166f6a3d8b1ddc42d9a98732e91b749ffb"
            }
          ]} />
        </Frame>
        <Rectangle name="mini art" x={241} y={34} w={26} h={30} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "9a537b9c1f67cfb3d3443a1c9eef465683b390ee"
          }
        ]} />
      </Frame>
      <Frame name="Close a loop" w={350} h={70}>
        <Frame name="Words" flex="row" w={350} h={24} gap={8} items="baseline">
          <Text color="#12203A" size={19} font="Barlow" weight="bold" lineHeight={23}>Close a loop</Text>
          <Frame name="Reward" flex="row" grow={1}>
            <Text color="#4F5F7B" font="Barlow" weight="medium" lineHeight={17}>80 XP, 10 coins</Text>
          </Frame>
          <Text color="#12203A" size={17} font="Barlow" weight="bold" lineHeight={20}>0 / 1</Text>
        </Frame>
        <Frame name="Fog lifted" y={28} w={350} h={42} overflow="hidden">
          <Rectangle name="loop art" w={350} h={42} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "ea91575539f61112d10299100accfa0a7cc8399b"
            }
          ]} />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Weekly" x={20} y={614} flex="col" w={350} gap={12}>
      <Frame name="Head" flex="row" w={350} justify="between" items="end">
        <Text color="#12203A" size={24} font="Barlow Semi Condensed" weight={800} lineHeight={29}>This week</Text>
        <Text color="#4F5F7B" size={15} font="Barlow" weight="medium" lineHeight={18}>4d 6h left</Text>
      </Frame>
      <Frame name="Explore on 5 days" w={350} h={70}>
        <Frame name="Words" flex="row" w={350} h={24} gap={8} items="baseline">
          <Text color="#12203A" size={19} font="Barlow" weight="bold" lineHeight={23}>Explore on 5 days</Text>
          <Frame name="Reward" flex="row" grow={1}>
            <Text color="#4F5F7B" font="Barlow" weight="medium" lineHeight={17}>180 XP, 40 coins</Text>
          </Frame>
          <Text color="#12203A" size={17} font="Barlow" weight="bold" lineHeight={20}>3 / 5</Text>
        </Frame>
        <Frame name="Fog lifted" y={28} w={350} h={42} overflow="hidden">
          <Rectangle name="days art" w={350} h={42} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "8c6f425fdaada315b1651e84a3c2431bde3da45f"
            }
          ]} />
        </Frame>
        <Rectangle name="mini art" x={188} y={34} w={26} h={30} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "9a537b9c1f67cfb3d3443a1c9eef465683b390ee"
          }
        ]} />
      </Frame>
    </Frame>
    <Frame name="Tab bar" y={752} w={390} h={92} bg="#F7FAFC">
      <Rectangle name="Edge" w={390} h={2} bg="#12203A" />
      <Frame name="Tabs" x={8} y={8} flex="row" w={374} h={52}>
        <Frame name="Map tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:map" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Map</Text>
        </Frame>
        <Frame name="Activity tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:human-run" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Activity</Text>
        </Frame>
        <Frame name="Guild tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:shield" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Guild</Text>
        </Frame>
        <Frame name="Goals tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#12203A">
          <Icon name="pixelarticons:flag" size={24} color="#F7FAFC" />
          <Text color="#F7FAFC" size={12} font="Barlow" weight="bold" lineHeight={14}>Goals</Text>
        </Frame>
        <Frame name="Profile tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:user" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Profile</Text>
        </Frame>
      </Frame>
      <Rectangle name="Home indicator" x={128} y={78} w={134} h={5} bg="#12203A" rounded={3} />
    </Frame>
  </Frame>
  <Frame name="2 Journal" w={390} h={844} bg="#E7EEF5" rounded={44} overflow="hidden">
    <Rectangle name="castle art" x={86} y={160} w={330} h={160} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "5c2da61b67512c02b2b188eebd0278f95889247d"
      }
    ]} opacity={0.7} />
    <Rectangle name="river art" x={184} y={410} w={247} h={120} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7fdf19b6351a0c577bf5e25c7be65f53a16f7176"
      }
    ]} />
    <Rectangle name="old art" x={-14} y={512} w={247} h={120} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ffad32c5e588b885202cb4573fbfcfdffb925ed6"
      }
    ]} />
    <Rectangle name="tivoli art" x={202} y={622} w={247} h={120} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "d1a6f10ff3ee10f1b378562b16e8a08dca72b49e"
      }
    ]} />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#12203A" size={17} font="Barlow" weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" w={64} h={18} gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#12203A" />
        <Icon name="ph:wifi-high-bold" size={17} color="#12203A" />
        <Icon name="ph:battery-full-fill" size={21} color="#12203A" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={62} flex="row" w={350} h={40} justify="between" items="center">
      <Text color="#12203A" size={34} font="Barlow Semi Condensed" weight={800} lineHeight={41}>Activity</Text>
      <Frame name="Actions" flex="row" h={24} gap={20}>
        <Icon name="pixelarticons:users" size={24} color="#12203A" />
        <Icon name="pixelarticons:notification" size={24} color="#12203A" />
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={108} flex="row" w={350} h={44} gap={24}>
      <Frame name="Journal" flex="col" h={44} gap={3} justify="center">
        <Text color="#12203A" size={18} font="Barlow" weight="bold" lineHeight={22}>Journal</Text>
        <Rectangle name="Mark" w="fill" h={4} bg="#12203A" />
      </Frame>
      <Frame name="Friends" flex="col" h={44} gap={3} justify="center">
        <Text color="#4F5F7B" size={18} font="Barlow" weight="bold" lineHeight={22}>Friends</Text>
        <Rectangle name="Mark" w="fill" h={4} bg="#E7EEF5" />
      </Frame>
    </Frame>
    <Frame name="Today" x={20} y={170} flex="row" w={150}>
      <Text color="#12203A" size={24} font="Barlow Semi Condensed" weight={800} lineHeight={29}>Today</Text>
    </Frame>
    <Frame name="Morning walk" x={20} y={214} flex="col" w={150} gap={1}>
      <Text color="#12203A" size={20} font="Barlow" weight="bold" lineHeight={24}>Morning walk</Text>
      <Text color="#4F5F7B" size={15} font="Barlow" weight="medium" lineHeight={18}>2.1 km, 24 min</Text>
      <Text color="#8A4B00" size={17} font="Barlow" weight="bold" lineHeight={20}>Pending</Text>
    </Frame>
    <Frame name="Sync" x={20} y={326} flex="row" w={350} h={56} gap={10} items="center" pr={6} pl={14} bg="#F7FAFC">
      <Frame name="Words" flex="col" grow={1}>
        <Text color="#12203A" size={16} font="Barlow" weight="bold" lineHeight={19}>Saved on this device</Text>
        <Text color="#4F5F7B" font="Barlow" weight="medium" lineHeight={17}>Rewards appear after sync.</Text>
      </Frame>
      <Frame name="Sync now" flex="row" h={44} items="center" py={0} px={14} bg="#12203A">
        <Text color="#FFFFFF" size={16} font="Barlow" weight="bold" lineHeight={19}>Sync now</Text>
      </Frame>
    </Frame>
    <Frame name="Earlier" x={20} y={398} flex="row" w={350} gap={12} items="center">
      <Text color="#12203A" size={24} font="Barlow Semi Condensed" weight={800} lineHeight={29}>Earlier</Text>
    </Frame>
    <Frame name="Tuesday run" x={20} y={440} flex="col" w={150} gap={1}>
      <Text color="#12203A" size={20} font="Barlow" weight="bold" lineHeight={24}>Tuesday run</Text>
      <Text color="#4F5F7B" size={15} font="Barlow" weight="medium" lineHeight={18}>4.2 km, 32 min</Text>
      <Text color="#1F6B47" size={17} font="Barlow" weight="bold" lineHeight={20}>+240 XP</Text>
    </Frame>
    <Frame name="Monday walk" x={206} y={536} flex="col" w={150} gap={1}>
      <Text color="#12203A" size={20} font="Barlow" weight="bold" lineHeight={24}>Monday walk</Text>
      <Text color="#4F5F7B" size={15} font="Barlow" weight="medium" lineHeight={18}>3.2 km, 42 min</Text>
      <Text color="#1F6B47" size={17} font="Barlow" weight="bold" lineHeight={20}>+760 XP</Text>
    </Frame>
    <Frame name="Sunday ride" x={20} y={646} flex="col" w={150} gap={1}>
      <Text color="#12203A" size={20} font="Barlow" weight="bold" lineHeight={24}>Sunday ride</Text>
      <Text color="#4F5F7B" size={15} font="Barlow" weight="medium" lineHeight={18}>11.7 km, 48 min</Text>
      <Text color="#1F6B47" size={17} font="Barlow" weight="bold" lineHeight={20}>+315 XP</Text>
    </Frame>
    <Frame name="Private" x={20} y={722} flex="row" w={200} gap={6} items="center">
      <Icon name="pixelarticons:lock" size={16} color="#4F5F7B" />
      <Text color="#4F5F7B" font="Barlow" weight="medium" lineHeight={17}>Private journal</Text>
    </Frame>
    <Frame name="Tab bar" y={752} w={390} h={92} bg="#F7FAFC">
      <Rectangle name="Edge" w={390} h={2} bg="#12203A" />
      <Frame name="Tabs" x={8} y={8} flex="row" w={374} h={52}>
        <Frame name="Map tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:map" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Map</Text>
        </Frame>
        <Frame name="Activity tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#12203A">
          <Icon name="pixelarticons:human-run" size={24} color="#F7FAFC" />
          <Text color="#F7FAFC" size={12} font="Barlow" weight="bold" lineHeight={14}>Activity</Text>
        </Frame>
        <Frame name="Guild tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:shield" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Guild</Text>
        </Frame>
        <Frame name="Goals tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:flag" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Goals</Text>
        </Frame>
        <Frame name="Profile tab" flex="col" h={52} grow={1} gap={2} justify="center" items="center" bg="#F7FAFC">
          <Icon name="pixelarticons:user" size={24} color="#4F5F7B" />
          <Text color="#4F5F7B" size={12} font="Barlow" weight="bold" lineHeight={14}>Profile</Text>
        </Frame>
      </Frame>
      <Rectangle name="Home indicator" x={128} y={78} w={134} h={5} bg="#12203A" rounded={3} />
    </Frame>
  </Frame>
</Frame>