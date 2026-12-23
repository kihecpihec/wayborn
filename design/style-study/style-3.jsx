<Frame name="Style 3 · Trail booklet" x={520} y={3200} flex="row" w={1290} h={844} gap={60}>
  <Frame name="3 Profile" w={390} h={844} bg="#FAFAF6" rounded={44} overflow="hidden">
    <Rectangle name="Cover" w={390} h={112} bg="#1F5C3F" />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#FFFFFF" size={17} font="Sofia Sans" weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" w={64} h={18} gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#FFFFFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFFFFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFFFFF" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={62} flex="row" w={350} h={40} justify="between" items="center">
      <Text color="#FFFFFF" size={28} font="Pixelify Sans" weight={600} lineHeight={34}>Trailkeeper</Text>
      <Frame name="Wallet" flex="row" h={40} gap={7} items="center">
        <Rectangle name="coin art" w={20} h={20} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "18aad782f8da2a6bb39ea833a690fe8511c7c68c"
          }
        ]} />
        <Text color="#FFFFFF" size={19} font="Sofia Sans" weight={800} lineHeight={23}>410</Text>
        <Frame name="gap" w={6} h={6} />
        <Icon name="material-symbols:settings-outline-rounded" size={26} color="#FFFFFF" />
      </Frame>
    </Frame>
    <Frame name="Photo" x={20} y={132} w={134} h={168} bg="#C9DFD0" stroke="#20231F">
      <Rectangle name="avatar art" x={25} y={22} w={84} h={140} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "303e4da601b6f4f7d195bfc1de1e35bb6a7d0be3"
        }
      ]} />
    </Frame>
    <Frame name="Fields" x={174} y={128} flex="col" w={196} gap={4}>
      <Frame name="Guild" flex="row" w={196} h={40} justify="between" items="end" pb={6} stroke="#20231F" strokeWeights={{ top: 0, right: 0, bottom: 1, left: 0 }}>
        <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>Guild</Text>
        <Text color="#20231F" size={19} font="Sofia Sans" weight={800} lineHeight={23}>Heron</Text>
      </Frame>
      <Frame name="Specialty" flex="row" w={196} h={40} justify="between" items="end" pb={6} stroke="#20231F" strokeWeights={{ top: 0, right: 0, bottom: 1, left: 0 }}>
        <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>Specialty</Text>
        <Text color="#20231F" size={19} font="Sofia Sans" weight={800} lineHeight={23}>Walker</Text>
      </Frame>
      <Frame name="League" flex="row" w={196} h={40} justify="between" items="end" pb={6} stroke="#20231F" strokeWeights={{ top: 0, right: 0, bottom: 1, left: 0 }}>
        <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>League</Text>
        <Text color="#20231F" size={19} font="Sofia Sans" weight={800} lineHeight={23}>Silver</Text>
      </Frame>
      <Frame name="Adventures" flex="row" w={196} h={40} justify="between" items="end" pb={6} stroke="#20231F" strokeWeights={{ top: 0, right: 0, bottom: 1, left: 0 }}>
        <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>Adventures</Text>
        <Text color="#20231F" size={19} font="Sofia Sans" weight={800} lineHeight={23}>48</Text>
      </Frame>
    </Frame>
    <Frame name="Guild stamp" x={95.70441350444898} y={248} w={72} h={72} opacity={0.92} rotate={-10}>
      <Ellipse name="Ring" w={72} h={72} bg="#FAFAF6E6" stroke="#2B5496" strokeWidth={3} />
      <Rectangle name="heron art" x={19} y={17} w={34} h={40} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c5632b1a14b3cb1e40727ee489c80379d6a2cf5d"
        }
      ]} />
    </Frame>
    <Frame name="Level" x={20} y={334} flex="row" w={350} h={24} justify="between" items="end">
      <Text color="#20231F" size={26} font="Sofia Sans Extra Condensed" weight={800} lineHeight={31}>Level 19</Text>
      <Text color="#5A6058" size={16} font="Sofia Sans" weight={600} lineHeight={19}>640 XP to level 20</Text>
    </Frame>
    <Frame name="Climb to level 20" x={20} y={362} w={350} h={74}>
      <Vector name="Whole climb" y={8} w={350} h={66} bg="#DDE4D8" paths={[
        {
          windingRule: "NONZERO",
          data: "M0 66L0 56L36 50L62 53L104 36L140 40L182 24L214 28L262 12L292 16L340 0L350 4L350 66L0 66Z"
        }
      ]} />
      <Vector name="Climbed" y={31} w={229} h={43} bg="#1F5C3F" paths={[
        {
          windingRule: "NONZERO",
          data: "M0 43L0 33L36 27L62 30L104 13L140 17L182 1L214 5L229 0L229 43L0 43Z"
        }
      ]} />
      <Frame name="Trail blaze" x={218} y={18} w={22} h={22}>
        <Ellipse name="Ring" w={22} h={22} bg="#C4262E" />
        <Ellipse name="Centre" x={6.38} y={6.38} w={9.24} h={9.24} bg="#FFFFFF" />
      </Frame>
    </Frame>
    <Frame name="Ground" x={20} y={450} flex="row" w={350}>
      <Frame name="Explored" flex="col" grow={1}>
        <Text color="#20231F" size={32} font="Sofia Sans Extra Condensed" weight={800} lineHeight={38}>12.6 ha</Text>
        <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>explored</Text>
      </Frame>
      <Frame name="Held" flex="col" grow={1}>
        <Text color="#20231F" size={32} font="Sofia Sans Extra Condensed" weight={800} lineHeight={38}>3.2 ha</Text>
        <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>held now</Text>
      </Frame>
    </Frame>
    <Frame name="Customize" x={20} y={524} flex="row" w={350} h={52} justify="center" items="center" bg="#C4262E" rounded={4}>
      <Text color="#FFFFFF" size={19} font="Sofia Sans" weight={800} lineHeight={23}>Customize</Text>
    </Frame>
    <Frame name="Links" x={20} y={588} flex="col" w={350}>
      <Frame name={"Stats & achievements"} flex="row" w={350} h={46} justify="between" items="center" stroke="#CDD3C8" strokeWeights={{ top: 0, right: 0, bottom: 1, left: 0 }}>
        <Text color="#20231F" size={17} font="Sofia Sans" weight="bold" lineHeight={20}>{"Stats & achievements"}</Text>
        <Icon name="material-symbols:chevron-right-rounded" size={24} color="#5A6058" />
      </Frame>
      <Frame name="Collection" flex="row" w={350} h={46} justify="between" items="center" strokeWeights={{ top: 0, right: 0, bottom: 0, left: 0 }}>
        <Text color="#20231F" size={17} font="Sofia Sans" weight="bold" lineHeight={20}>Collection</Text>
        <Icon name="material-symbols:chevron-right-rounded" size={24} color="#5A6058" />
      </Frame>
    </Frame>
    <Frame name="Tab bar" y={756} w={390} h={88} bg="#FAFAF6">
      <Rectangle name="Edge" w={390} h={1} bg="#CDD3C8" />
      <Frame name="Tabs" x={8} y={6} flex="row" w={374} h={54}>
        <Frame name="Map tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:map-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Map</Text>
        </Frame>
        <Frame name="Activity tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:footprint-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Activity</Text>
        </Frame>
        <Frame name="Guild tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:shield-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Guild</Text>
        </Frame>
        <Frame name="Goals tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:signpost-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Goals</Text>
        </Frame>
        <Frame name="Profile tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:person-outline-rounded" size={26} color="#C4262E" />
          <Text color="#C4262E" size={13} font="Sofia Sans" weight={800} lineHeight={16}>Profile</Text>
        </Frame>
      </Frame>
      <Rectangle name="Home indicator" x={128} y={74} w={134} h={5} bg="#20231F" rounded={3} />
    </Frame>
  </Frame>
  <Frame name="3 Goals" w={390} h={844} bg="#FAFAF6" rounded={44} overflow="hidden">
    <Rectangle name="Cover" w={390} h={150} bg="#1F5C3F" />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#FFFFFF" size={17} font="Sofia Sans" weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" w={64} h={18} gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#FFFFFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFFFFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFFFFF" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={62} flex="row" w={350} h={40} justify="between" items="center">
      <Text color="#FFFFFF" size={38} font="Sofia Sans Extra Condensed" weight={800} lineHeight={46}>Goals</Text>
      <Icon name="material-symbols:history-rounded" size={26} color="#FFFFFF" />
    </Frame>
    <Frame name="Sections" x={20} y={106} flex="row" w={350} h={44} gap={22}>
      <Frame name="Now" flex="col" h={44} gap={6} justify="end">
        <Text color="#FFFFFF" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>Now</Text>
        <Rectangle name="Mark" w="fill" h={5} bg="#FAFAF6" />
      </Frame>
      <Frame name="Mastery" flex="col" h={44} gap={6} justify="end">
        <Text color="#C9DFD0" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>Mastery</Text>
        <Rectangle name="Mark" w="fill" h={5} bg="#1F5C3F" />
      </Frame>
      <Frame name="Trials" flex="col" h={44} gap={6} justify="end">
        <Text color="#C9DFD0" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>Trials</Text>
        <Rectangle name="Mark" w="fill" h={5} bg="#1F5C3F" />
      </Frame>
    </Frame>
    <Rectangle name="Post" x={189} y={160} w={12} h={596} bg="#8B9088" />
    <Frame name="Close a valid loop" y={170} w={390} h={80}>
      <Vector name="Board" x={32} w={340} h={56} bg="#1F5C3F" paths={[
        {
          windingRule: "NONZERO",
          data: "M0 0L308 0L340 28L308 56L0 56L0 0Z"
        }
      ]} />
      <Frame name="Words" x={46} flex="row" w={286} h={56} justify="between" items="center">
        <Text color="#FFFFFF" size={31} font="Sofia Sans Extra Condensed" weight={800} lineHeight={37}>Close a valid loop</Text>
        <Text color="#FFFFFF" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>1 day to go</Text>
      </Frame>
      <Frame name="Caption" x={32} y={56} flex="row" w={340} h={20}>
        <Frame name="Caption text" flex="row" py={0} px={4} bg="#FAFAF6">
          <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>Pinned. 19 of 20 days, for the Meridian mantle</Text>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Today" x={20} y={264} flex="row" w={350} h={28} justify="between" items="center" bg="#FAFAF6">
      <Text color="#20231F" size={26} font="Sofia Sans Extra Condensed" weight={800} lineHeight={31}>Today</Text>
      <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>6h 12m left</Text>
    </Frame>
    <Frame name="Walk 3 km" y={300} w={390} h={80}>
      <Vector name="Board" x={32} w={340} h={56} bg="#C4262E" paths={[
        {
          windingRule: "NONZERO",
          data: "M0 0L308 0L340 28L308 56L0 56L0 0Z"
        }
      ]} />
      <Frame name="Words" x={46} flex="row" w={286} h={56} justify="between" items="center">
        <Text color="#FFFFFF" size={31} font="Sofia Sans Extra Condensed" weight={800} lineHeight={37}>Walk 3 km</Text>
        <Text color="#FFFFFF" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>0.9 km to go</Text>
      </Frame>
      <Frame name="Caption" x={32} y={56} flex="row" w={340} h={20}>
        <Frame name="Caption text" flex="row" py={0} px={4} bg="#FAFAF6">
          <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>70% done. 40 XP, 10 coins</Text>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Explore 20 places" y={390} w={390} h={80}>
      <Vector name="Board" x={18} w={340} h={56} bg="#C4262E" paths={[
        {
          windingRule: "NONZERO",
          data: "M340 0L32 0L0 28L32 56L340 56L340 0Z"
        }
      ]} />
      <Frame name="Words" x={56} flex="row" w={286} h={56} justify="between" items="center">
        <Text color="#FFFFFF" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>5 to go</Text>
        <Text color="#FFFFFF" size={31} font="Sofia Sans Extra Condensed" weight={800} lineHeight={37}>Explore 20 places</Text>
      </Frame>
      <Frame name="Caption" x={18} y={56} flex="row" w={340} h={20} justify="end">
        <Frame name="Caption text" flex="row" py={0} px={4} bg="#FAFAF6">
          <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>15 of 20. 60 XP, 18 coins</Text>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Close a loop" y={480} w={390} h={80}>
      <Vector name="Board" x={32} w={340} h={56} bg="#C4262E" paths={[
        {
          windingRule: "NONZERO",
          data: "M0 0L308 0L340 28L308 56L0 56L0 0Z"
        }
      ]} />
      <Frame name="Words" x={46} flex="row" w={286} h={56} justify="between" items="center">
        <Text color="#FFFFFF" size={31} font="Sofia Sans Extra Condensed" weight={800} lineHeight={37}>Close a loop</Text>
        <Text color="#FFFFFF" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>1 to go</Text>
      </Frame>
      <Frame name="Caption" x={32} y={56} flex="row" w={340} h={20}>
        <Frame name="Caption text" flex="row" py={0} px={4} bg="#FAFAF6">
          <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>0 of 1. 80 XP, 10 coins</Text>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="This week" x={20} y={576} flex="row" w={350} h={28} justify="between" items="center" bg="#FAFAF6">
      <Text color="#20231F" size={26} font="Sofia Sans Extra Condensed" weight={800} lineHeight={31}>This week</Text>
      <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>4d 6h left</Text>
    </Frame>
    <Frame name="Explore on 5 days" y={612} w={390} h={80}>
      <Vector name="Board" x={18} w={340} h={56} bg="#C4262E" paths={[
        {
          windingRule: "NONZERO",
          data: "M340 0L32 0L0 28L32 56L340 56L340 0Z"
        }
      ]} />
      <Frame name="Words" x={56} flex="row" w={286} h={56} justify="between" items="center">
        <Text color="#FFFFFF" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>2 to go</Text>
        <Text color="#FFFFFF" size={31} font="Sofia Sans Extra Condensed" weight={800} lineHeight={37}>Explore on 5 days</Text>
      </Frame>
      <Frame name="Caption" x={18} y={56} flex="row" w={340} h={20} justify="end">
        <Frame name="Caption text" flex="row" py={0} px={4} bg="#FAFAF6">
          <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>3 of 5. 180 XP, 40 coins</Text>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Tab bar" y={756} w={390} h={88} bg="#FAFAF6">
      <Rectangle name="Edge" w={390} h={1} bg="#CDD3C8" />
      <Frame name="Tabs" x={8} y={6} flex="row" w={374} h={54}>
        <Frame name="Map tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:map-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Map</Text>
        </Frame>
        <Frame name="Activity tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:footprint-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Activity</Text>
        </Frame>
        <Frame name="Guild tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:shield-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Guild</Text>
        </Frame>
        <Frame name="Goals tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:signpost-outline-rounded" size={26} color="#C4262E" />
          <Text color="#C4262E" size={13} font="Sofia Sans" weight={800} lineHeight={16}>Goals</Text>
        </Frame>
        <Frame name="Profile tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:person-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Profile</Text>
        </Frame>
      </Frame>
      <Rectangle name="Home indicator" x={128} y={74} w={134} h={5} bg="#20231F" rounded={3} />
    </Frame>
  </Frame>
  <Frame name="3 Journal" w={390} h={844} bg="#FAFAF6" rounded={44} overflow="hidden">
    <Rectangle name="Cover" w={390} h={150} bg="#1F5C3F" />
    <Frame name="Status bar" w={390} h={54}>
      <Text x={40} y={17} color="#FFFFFF" size={17} font="Sofia Sans" weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" w={64} h={18} gap={5} items="center">
        <Icon name="ph:cell-signal-full-fill" size={17} color="#FFFFFF" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFFFFF" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFFFFF" />
      </Frame>
    </Frame>
    <Frame name="Header" x={20} y={62} flex="row" w={350} h={40} justify="between" items="center">
      <Text color="#FFFFFF" size={38} font="Sofia Sans Extra Condensed" weight={800} lineHeight={46}>Activity</Text>
      <Frame name="Actions" flex="row" h={26} gap={18}>
        <Icon name="material-symbols:group-outline-rounded" size={26} color="#FFFFFF" />
        <Icon name="material-symbols:notifications-outline-rounded" size={26} color="#FFFFFF" />
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={106} flex="row" w={350} h={44} gap={22}>
      <Frame name="Journal" flex="col" h={44} gap={6} justify="end">
        <Text color="#FFFFFF" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>Journal</Text>
        <Rectangle name="Mark" w="fill" h={5} bg="#FAFAF6" />
      </Frame>
      <Frame name="Friends" flex="col" h={44} gap={6} justify="end">
        <Text color="#C9DFD0" size={18} font="Sofia Sans" weight="bold" lineHeight={22}>Friends</Text>
        <Rectangle name="Mark" w="fill" h={5} bg="#1F5C3F" />
      </Frame>
    </Frame>
    <Frame name="Sync" x={20} y={162} flex="row" w={350} h={60} gap={10} items="center" stroke="#CDD3C8" strokeWeights={{ top: 0, right: 0, bottom: 1, left: 0 }}>
      <Frame name="Words" flex="col" grow={1}>
        <Text color="#20231F" size={17} font="Sofia Sans" weight={800} lineHeight={20}>Saved on this device</Text>
        <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>Rewards appear after sync.</Text>
      </Frame>
      <Frame name="Sync now" flex="row" h={44} items="center" py={0} px={16} bg="#C4262E" rounded={4}>
        <Text color="#FFFFFF" size={17} font="Sofia Sans" weight={800} lineHeight={20}>Sync now</Text>
      </Frame>
    </Frame>
    <Frame name="Pending stamp" x={34} y={240} w={136} h={136}>
      <Ellipse name="Waiting ring" w={136} h={136} stroke="#5A6058" strokeWidth={2} strokeDash={[4, 4]} />
      <Frame name="Stamp face" flex="col" h={136} w={136} gap={3} justify="center" items="center">
        <Text color="#5A6058" size={17} font="Sofia Sans Extra Condensed" weight={800} lineHeight={20}>Today</Text>
        <Rectangle name="wink art" w={33} h={54} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "27b31b23e7d165ba31f0bea1457e5c5f934901fb"
          }
        ]} opacity={0.3} />
        <Text color="#5A6058" size={21} font="Sofia Sans Extra Condensed" weight={800} lineHeight={25}>2.1 km</Text>
      </Frame>
    </Frame>
    <Frame name="Morning walk" x={20} y={384} flex="col" w={165} items="center">
      <Text color="#20231F" size={18} font="Sofia Sans" weight={800} lineHeight={22}>Morning walk</Text>
      <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>24 min</Text>
      <Text color="#8A4B00" size={16} font="Sofia Sans" weight={800} lineHeight={19}>Pending</Text>
    </Frame>
    <Frame name="Tuesday stamp" x={220} y={240} w={136} h={136} rotate={-9}>
      <Ellipse name="Outer ring" w={136} h={136} stroke="#C4262E" strokeWidth={4} />
      <Ellipse name="Inner ring" x={9} y={9} w={118} h={118} stroke="#C4262E" strokeWidth={1.5} />
      <Frame name="Stamp face" flex="col" h={136} w={136} gap={3} justify="center" items="center">
        <Text color="#C4262E" size={17} font="Sofia Sans Extra Condensed" weight={800} lineHeight={20}>Tuesday</Text>
        <Rectangle name="run art" w={46} h={54} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "de7f051bbb266e928d9cbc0604e52776198b2f95"
          }
        ]} />
        <Text color="#C4262E" size={21} font="Sofia Sans Extra Condensed" weight={800} lineHeight={25}>4.2 km</Text>
      </Frame>
    </Frame>
    <Frame name="Tuesday run" x={205} y={384} flex="col" w={165} items="center">
      <Text color="#20231F" size={18} font="Sofia Sans" weight={800} lineHeight={22}>Tuesday run</Text>
      <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>32 min</Text>
      <Text color="#1F5C3F" size={16} font="Sofia Sans" weight={800} lineHeight={19}>+240 XP</Text>
    </Frame>
    <Frame name="Monday stamp" x={24} y={490} w={156} h={112} rotate={5}>
      <Rectangle name="Outer frame" w={156} h={112} stroke="#2B5496" strokeWidth={4} />
      <Rectangle name="Inner frame" x={8} y={8} w={140} h={96} stroke="#2B5496" strokeWidth={1.5} />
      <Frame name="Stamp face" flex="row" w={156} h={112} gap={12} justify="center" items="center">
        <Rectangle name="walk art" w={37} h={60} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "c9e7d2211f24d0a8d7ae0fd78f2344431787eaea"
          }
        ]} />
        <Frame name="Words" flex="col">
          <Text color="#2B5496" size={19} font="Sofia Sans Extra Condensed" weight={800} lineHeight={23}>Monday</Text>
          <Text color="#2B5496" size={28} font="Sofia Sans Extra Condensed" weight={800} lineHeight={34}>3.2 km</Text>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Monday walk" x={20} y={624} flex="col" w={165} items="center">
      <Text color="#20231F" size={18} font="Sofia Sans" weight={800} lineHeight={22}>Monday walk</Text>
      <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>42 min</Text>
      <Text color="#1F5C3F" size={16} font="Sofia Sans" weight={800} lineHeight={19}>+760 XP</Text>
    </Frame>
    <Frame name="Sunday stamp" x={220} y={478} w={136} h={136} rotate={7}>
      <Ellipse name="Outer ring" w={136} h={136} stroke="#1F5C3F" strokeWidth={4} />
      <Ellipse name="Inner ring" x={9} y={9} w={118} h={118} stroke="#1F5C3F" strokeWidth={1.5} />
      <Frame name="Stamp face" flex="col" h={136} w={136} gap={3} justify="center" items="center">
        <Text color="#1F5C3F" size={17} font="Sofia Sans Extra Condensed" weight={800} lineHeight={20}>Sunday</Text>
        <Rectangle name="cycle art" w={68} h={52} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "f2264c26d060e53c23906396affcdad670c041ac"
          }
        ]} />
        <Text color="#1F5C3F" size={21} font="Sofia Sans Extra Condensed" weight={800} lineHeight={25}>11.7 km</Text>
      </Frame>
    </Frame>
    <Frame name="Sunday ride" x={205} y={624} flex="col" w={165} items="center">
      <Text color="#20231F" size={18} font="Sofia Sans" weight={800} lineHeight={22}>Sunday ride</Text>
      <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>48 min</Text>
      <Text color="#1F5C3F" size={16} font="Sofia Sans" weight={800} lineHeight={19}>+315 XP</Text>
    </Frame>
    <Frame name="Private" x={20} y={716} flex="row" w={350} gap={6} justify="center" items="center">
      <Icon name="material-symbols:lock-outline" size={18} color="#5A6058" />
      <Text color="#5A6058" size={15} font="Sofia Sans" weight="medium" lineHeight={18}>Private journal</Text>
    </Frame>
    <Frame name="Tab bar" y={756} w={390} h={88} bg="#FAFAF6">
      <Rectangle name="Edge" w={390} h={1} bg="#CDD3C8" />
      <Frame name="Tabs" x={8} y={6} flex="row" w={374} h={54}>
        <Frame name="Map tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:map-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Map</Text>
        </Frame>
        <Frame name="Activity tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:footprint-rounded" size={26} color="#C4262E" />
          <Text color="#C4262E" size={13} font="Sofia Sans" weight={800} lineHeight={16}>Activity</Text>
        </Frame>
        <Frame name="Guild tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:shield-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Guild</Text>
        </Frame>
        <Frame name="Goals tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:signpost-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Goals</Text>
        </Frame>
        <Frame name="Profile tab" flex="col" h={54} grow={1} gap={2} justify="center" items="center">
          <Icon name="material-symbols:person-outline-rounded" size={26} color="#5A6058" />
          <Text color="#5A6058" size={13} font="Sofia Sans" weight={600} lineHeight={16}>Profile</Text>
        </Frame>
      </Frame>
      <Rectangle name="Home indicator" x={128} y={74} w={134} h={5} bg="#20231F" rounded={3} />
    </Frame>
  </Frame>
</Frame>