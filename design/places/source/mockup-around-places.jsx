<Frame name="Around the other places" y={3000} flex="row" gap={60}>
  <Frame name="Activity · Friends at the fire" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Fire scene" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f46d2f9b1762604b2d256e2aef51c57540a2a659"
      }
    ]} />
    <Rectangle name="Maja’s zone" x={99} y={142} w={192} h={120} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "7eefb92e698064cd83b82fed6586af6bdd21badf"
      }
    ]} />
    <Frame name="Caption" x={95} y={268} flex="col" w={200} items="center">
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Maja’s walk</Text>
      <Text color="#C9D9F2" weight={600} lineHeight={18}>3 ha  ·  38 min</Text>
    </Frame>
    <Rectangle name="Luka" x={8} y={412} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "3639622816b2fa25857110b28b461d8b7569ba75"
      }
    ]} />
    <Rectangle name="You" x={79} y={412} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Maja" x={256} y={412} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "9faa7d2438d1153a9ab28871c76831b4a63aa39b"
      }
    ]} />
    <Rectangle name="Tine" x={324} y={412} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "138bbd1e0f7d939b5bf993a2e6ed115726731e8d"
      }
    ]} />
    <Frame name="Name Luka" x={8} y={386} flex="row" w={63} h={22} justify="center">
      <Frame name="Tag" flex="row" h={22} items="center" py={0} px={7} bg="#1A1422CC" rounded={6}>
        <Text color="#F9FAFF" size={12} weight="bold" lineHeight={16}>Luka</Text>
      </Frame>
    </Frame>
    <Frame name="Name You" x={79} y={386} flex="row" w={63} h={22} justify="center">
      <Frame name="Tag" flex="row" h={22} items="center" py={0} px={7} bg="#1A1422CC" rounded={6}>
        <Text color="#F9FAFF" size={12} weight="bold" lineHeight={16}>You</Text>
      </Frame>
    </Frame>
    <Frame name="Name Maja" x={256} y={386} flex="row" w={63} h={22} justify="center">
      <Frame name="Tag" flex="row" h={22} items="center" py={0} px={7} bg="#9BC9FF" rounded={6}>
        <Text color="#141821" size={12} weight="bold" lineHeight={16}>Maja</Text>
      </Frame>
    </Frame>
    <Frame name="Name Tine" x={324} y={386} flex="row" w={63} h={22} justify="center">
      <Frame name="Tag" flex="row" h={22} items="center" py={0} px={7} bg="#1A1422CC" rounded={6}>
        <Text color="#F9FAFF" size={12} weight="bold" lineHeight={16}>Tine</Text>
      </Frame>
    </Frame>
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
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Sections" flex="row" h={44} items="center" p={3} bg="#322840" rounded={14}>
        <Frame name="Journal" flex="row" w={84} h={38} justify="center" items="center" bg="#322840" rounded={11}>
          <Text color="#C9BBD0" weight="bold" lineHeight={18}>Journal</Text>
        </Frame>
        <Frame name="Friends" flex="row" w={84} h={38} justify="center" items="center" bg="#5A4A6C" rounded={11}>
          <Text color="#F9FAFF" weight="bold" lineHeight={18}>Friends</Text>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Maja" x={12} y={522} flex="row" w={366} h={54} justify="between" items="center" py={0} px={14} bg="#3A2E4A" rounded={12}>
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:footprints" size={22} color="#9BC9FF" />
        <Frame name="Text" flex="col">
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Maja</Text>
          <Text color="#C9BBD0" weight={600} lineHeight={18}>Walk  ·  38 min  ·  3 ha</Text>
        </Frame>
      </Frame>
      <Icon name="lucide:chevron-right" size={18} color="#C9BBD0" />
    </Frame>
    <Frame name="Luka" x={12} y={580} flex="row" w={366} h={54} justify="between" items="center" py={0} px={14} bg="#1A142200" rounded={12}>
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:zap" size={22} color="#C9BBD0" />
        <Frame name="Text" flex="col">
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Luka</Text>
          <Text color="#C9BBD0" weight={600} lineHeight={18}>Run  ·  38 min  ·  6.4 km</Text>
        </Frame>
      </Frame>
      <Icon name="lucide:chevron-right" size={18} color="#C9BBD0" />
    </Frame>
    <Frame name="Tine" x={12} y={638} flex="row" w={366} h={54} justify="between" items="center" py={0} px={14} bg="#1A142200" rounded={12}>
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:bike" size={22} color="#C9BBD0" />
        <Frame name="Text" flex="col">
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Tine</Text>
          <Text color="#C9BBD0" weight={600} lineHeight={18}>Cycle  ·  46 min  ·  12 km</Text>
        </Frame>
      </Frame>
      <Icon name="lucide:chevron-right" size={18} color="#C9BBD0" />
    </Frame>
    <Frame name="Privacy" x={20} y={700} flex="row" w={350} h={40} gap={10} justify="center" items="center">
      <Icon name="lucide:lock" size={17} color="#88EDC0" />
      <Text color="#C9BBD0" weight={600} lineHeight={18}>Routes and live locations stay private</Text>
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
  <Frame name="Activity · No adventures yet" w={390} h={844} bg="#1A1422" rounded={44} overflow="hidden">
    <Rectangle name="Unlit fire scene" w={390} h={516} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "dfd40d1f740721fa629ea8e47fec7038e02a6452"
      }
    ]} />
    <Rectangle name="You" x={79} y={412} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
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
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Activity</Text>
      <Frame name="Sections" flex="row" h={44} items="center" p={3} bg="#322840" rounded={14}>
        <Frame name="Journal" flex="row" w={84} h={38} justify="center" items="center" bg="#5A4A6C" rounded={11}>
          <Text color="#F9FAFF" weight="bold" lineHeight={18}>Journal</Text>
        </Frame>
        <Frame name="Friends" flex="row" w={84} h={38} justify="center" items="center" bg="#322840" rounded={11}>
          <Text color="#C9BBD0" weight="bold" lineHeight={18}>Friends</Text>
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Message" x={20} y={534} flex="col" w={350} gap={8} items="center">
      <Text color="#F9FAFF" size={28} font="Pixelify Sans" weight={600} lineHeight={36}>No adventures yet</Text>
      <Frame name="Text" flex="col" gap={1} items="center">
        <Text color="#C9BBD0" size={16} weight={600} lineHeight={21}>Start on the map. Every saved</Text>
        <Text color="#C9BBD0" size={16} weight={600} lineHeight={21}>adventure will appear here.</Text>
      </Frame>
    </Frame>
    <Frame name="Go to map" x={20} y={650} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:map" size={20} color="#141821" />
      <Text color="#141821" size={17} weight="bold" lineHeight={22}>Go to map</Text>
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
  <Frame name="Find a guild · The guild street" w={390} h={844} bg="#2A1722" rounded={44} overflow="hidden">
    <Rectangle name="Street scene" x={-1} w={392} h={392} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b58cca6cfc3b3723a21799c46ae00e47f6e87041"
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
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Guilds</Text>
      <Frame name="Actions" flex="row" gap={8} items="center">
        <Frame name="Create guild" flex="row" h={44} gap={7} items="center" py={0} px={14} bg="#2A1722" rounded={22}>
          <Icon name="lucide:plus" size={18} color="#88EDC0" />
          <Text color="#88EDC0" size={15} weight="bold" lineHeight={20}>Create</Text>
        </Frame>
        <Frame name="Frontier" flex="row" w={44} h={44} justify="center" items="center" bg="#2A1722" rounded={22}>
          <Icon name="lucide:mountain" size={21} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Search" x={20} y={398} flex="row" w={350} h={44} gap={11} items="center" py={0} px={14} bg="#472838" rounded={14}>
      <Icon name="lucide:search" size={19} color="#DDC2CC" />
      <Text color="#DDC2CC" size={16} weight="medium" lineHeight={21}>Search guilds</Text>
    </Frame>
    <Frame name="Sections" x={20} y={450} flex="row" w={350} h={44} items="center" p={3} bg="#2A1722" rounded={14}>
      <Frame name="Near you" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#6B3F54" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Near you</Text>
      </Frame>
      <Frame name="Most active" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#2A1722" rounded={11}>
        <Text color="#DDC2CC" size={15} weight="bold" lineHeight={20}>Most active</Text>
      </Frame>
      <Frame name="New" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#2A1722" rounded={11}>
        <Text color="#DDC2CC" size={15} weight="bold" lineHeight={20}>New</Text>
      </Frame>
    </Frame>
    <Frame name="Heron" x={20} y={502} w={350} h={58}>
      <Rectangle name="Emblem" y={5} w={40} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f86a1948e4ad83de76fac1ceffd27ac38e06d927"
        }
      ]} />
      <Frame name="Line" x={56} flex="row" w={294} h={57} justify="between" items="center">
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Heron</Text>
          <Text color="#DDC2CC" weight={600} lineHeight={18}>6 members  ·  7.1 ha</Text>
        </Frame>
        <Icon name="lucide:chevron-right" size={18} color="#DDC2CC" />
      </Frame>
      <Rectangle name="Rule" x={56} y={57} w={294} h={1} bg="#54303F" />
    </Frame>
    <Frame name="Ember Watch" x={20} y={562} w={350} h={58}>
      <Rectangle name="Emblem" y={5} w={40} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "a084dff67020731fd70b8866d6c517288002063f"
        }
      ]} />
      <Frame name="Line" x={56} flex="row" w={294} h={57} justify="between" items="center">
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Ember Watch</Text>
          <Text color="#DDC2CC" weight={600} lineHeight={18}>8 members  ·  5.2 ha</Text>
        </Frame>
        <Icon name="lucide:chevron-right" size={18} color="#DDC2CC" />
      </Frame>
      <Rectangle name="Rule" x={56} y={57} w={294} h={1} bg="#54303F" />
    </Frame>
    <Frame name="Northgate" x={20} y={622} w={350} h={58}>
      <Rectangle name="Emblem" y={5} w={40} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "069955dab94d5d1e6ebe9c53da43a52fc46a52b3"
        }
      ]} />
      <Frame name="Line" x={56} flex="row" w={294} h={57} justify="between" items="center">
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Northgate</Text>
          <Text color="#DDC2CC" weight={600} lineHeight={18}>5 members  ·  4.1 ha</Text>
        </Frame>
        <Icon name="lucide:chevron-right" size={18} color="#DDC2CC" />
      </Frame>
      <Rectangle name="Rule" x={56} y={57} w={294} h={1} bg="#54303F" />
    </Frame>
    <Frame name="Mossgate" x={20} y={682} w={350} h={58}>
      <Rectangle name="Emblem" y={5} w={40} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "1973fc9c19cd876fef70e934b6b4e2ce677ee7b0"
        }
      ]} />
      <Frame name="Line" x={56} flex="row" w={294} h={57} justify="between" items="center">
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Mossgate</Text>
          <Text color="#DDC2CC" weight={600} lineHeight={18}>3 members  ·  1.4 ha</Text>
        </Frame>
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
  <Frame name="Trials · The crystal cave" w={390} h={844} bg="#0E1024" rounded={44} overflow="hidden">
    <Rectangle name="Cave scene" x={-1} w={392} h={448} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "3f565866c793c6d26ad445c420a0cc608fcb0186"
      }
    ]} />
    <Rectangle name="Triple compass" x={135} y={218} w={120} h={120} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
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
      <Text color="#F9FAFF" size={28} weight={800} lineHeight={36}>Goals</Text>
      <Frame name="Actions" flex="row" gap={8}>
        <Frame name="Help" flex="row" w={44} h={44} justify="center" items="center" bg="#1C2148" rounded={22}>
          <Icon name="lucide:circle-help" size={21} color="#F9FAFF" />
        </Frame>
        <Frame name="History" flex="row" w={44} h={44} justify="center" items="center" bg="#1C2148" rounded={22}>
          <Icon name="lucide:history" size={21} color="#F9FAFF" />
        </Frame>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={106} flex="row" w={350} h={44} items="center" p={3} bg="#1C2148" rounded={14}>
      <Frame name="Now" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#1C2148" rounded={11}>
        <Text color="#C2CAEC" size={15} weight="bold" lineHeight={20}>Now</Text>
      </Frame>
      <Frame name="Mastery" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#1C2148" rounded={11}>
        <Text color="#C2CAEC" size={15} weight="bold" lineHeight={20}>Mastery</Text>
      </Frame>
      <Frame name="Trials" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#3E4684" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Trials</Text>
      </Frame>
    </Frame>
    <Frame name="Title" x={20} y={440} flex="col" w={350} gap={3} items="center">
      <Text color="#F9FAFF" size={28} font="Pixelify Sans" weight={600} lineHeight={36}>Triple compass</Text>
      <Text color="#C2CAEC" size={15} weight={600} lineHeight={20}>Complete all three in one adventure.</Text>
    </Frame>
    <Frame name="Walk 3 km, run 4 km or cycle 10 km" x={36} y={512} flex="row" w={330} h={30} gap={14} items="center">
      <Icon name="lucide:footprints" size={21} color="#8FE8E0" />
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Walk 3 km, run 4 km or cycle 10 km</Text>
    </Frame>
    <Frame name="Explore 20 places" x={36} y={550} flex="row" w={330} h={30} gap={14} items="center">
      <Icon name="lucide:compass" size={21} color="#8FE8E0" />
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Explore 20 places</Text>
    </Frame>
    <Frame name="Close one valid loop" x={36} y={588} flex="row" w={330} h={30} gap={14} items="center">
      <Icon name="lucide:route" size={21} color="#8FE8E0" />
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Close one valid loop</Text>
    </Frame>
    <Rectangle name="Rule" x={20} y={630} w={350} h={1} bg="#2E3568" />
    <Frame name="Today’s result" x={20} y={632} flex="row" w={350} h={48} justify="between" items="center">
      <Text color="#F9FAFF" size={16} weight={600} lineHeight={21}>Today’s result</Text>
      <Icon name="lucide:chevron-right" size={18} color="#C2CAEC" />
    </Frame>
    <Frame name="Pin objective" x={20} y={688} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:pin" size={20} color="#141821" />
      <Text color="#141821" size={17} weight="bold" lineHeight={22}>Pin objective</Text>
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
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Guild</Text>
      </Frame>
      <Frame name="Goals" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:flag" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Goals</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
</Frame>