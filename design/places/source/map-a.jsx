<Frame name="Before an adventure" y={100} flex="row" gap={60}>
  <Frame name="01 · Ready to play" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f0e3445b7c4707a26ee2945e319720d35bd307bf"
      }
    ]} />
    <Frame name="Leather pack" y={636} w={390} h={208}>
      <Rectangle name="Leather" y={24} w={390} h={184} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "5ac49010283479b03966a9808802bbafa08ac0a2"
        }
      ]} />
    </Frame>
    <Frame name="Goals note" x={18} y={118} w={120} h={54}>
      <Rectangle name="Paper" w={120} h={54} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "52068730b183ea244f9caf26b947bbdf6c880a6c"
        }
      ]} />
      <Text x={16} y={19} w={52} color="#33191F" size={17} font="Signika" weight="bold" lineHeight={22}>Goals</Text>
      <Frame name="Ready to collect" x={76} y={19} flex="row" w={26} h={22} justify="center" items="center" bg="#C23B3B" rounded={4}>
        <Text color="#FFFFFF" font="Signika" weight="bold" lineHeight={18}>1</Text>
      </Frame>
    </Frame>
    <Frame name="Level sign" x={14} y={62} w={128} h={60}>
      <Rectangle name="Board" w={128} h={60} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "363cd268e876e365b2259bbb77ccd7620638a2d0"
        }
      ]} />
      <Rectangle name="You" x={10} y={18} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "bbc80e86d5df1d8b7c3f7722ba37ffc01759fed9"
        }
      ]} />
      <Text x={54} y={15} w={66} color="#33191F" size={21} font="Jersey 20" lineHeight={24}>Lv. 19</Text>
      <Rectangle name="Track" x={54} y={41} w={60} h={6} bg="#33191F38" rounded={2} />
      <Rectangle name="Progress" x={54} y={41} w={38} h={6} bg="#2F7F52" rounded={2} />
    </Frame>
    <Frame name="Reset tag" x={236} y={62} w={140} h={54}>
      <Rectangle name="Tag" w={140} h={54} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "f3d6ada5b5bc49f9e2a1682bc311507bd60d3906"
        }
      ]} />
      <Rectangle name="Hourglass" x={15} y={21} w={20} h={26} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "340bd2a65a9c3faa5ca82f5c7676057d7a19198b"
        }
      ]} />
      <Text x={40} y={24} w={96} color="#33191F" font="Signika" weight={600} lineHeight={18}>Reset in 2d 6h</Text>
    </Frame>
    <Frame name="Map style" x={328} y={528} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:layers" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Center on you" x={328} y={580} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:locate" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Unicorn" x={12} y={566} w={68} h={68}>
      <Rectangle name="Brass" y={4} w={64} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "dd341c04e8db086f054f6e4c320589471d47ac7e"
        }
      ]} />
      <Rectangle name="Comet" x={14} y={16} w={38} h={38} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "0540efe77f14cee53a696a77bcb39f8c670e71f8"
        }
      ]} />
      <Frame name="Trips left" x={45} flex="row" w={23} h={23} justify="center" items="center" bg="#FFCE51" stroke="#17131F" strokeWidth={2} rounded={12}>
        <Text color="#141821" font="Signika" weight="bold" lineHeight={18}>3</Text>
      </Frame>
    </Frame>
    <Frame name="Play" x={20} y={668} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:play" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Play</Text>
    </Frame>
    <Text x={20} y={727} w={350} color="#E8D0BA" size={12} font="Signika" weight="medium" textAlign="center" lineHeight={16}>© OpenStreetMap  ·  © OpenMapTiles  ·  OpenFreeMap</Text>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
  <Frame name="02 · The first time" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "5183dcaae444937f2fe75d46f481a1be1d9ae885"
      }
    ]} />
    <Frame name="Leather pack" y={588} w={390} h={256}>
      <Rectangle name="Leather" y={24} w={390} h={232} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "5ac49010283479b03966a9808802bbafa08ac0a2"
        }
      ]} />
    </Frame>
    <Frame name="Goals note" x={18} y={118} w={120} h={54}>
      <Rectangle name="Paper" w={120} h={54} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "52068730b183ea244f9caf26b947bbdf6c880a6c"
        }
      ]} />
      <Text y={19} w={120} color="#33191F" size={17} font="Signika" weight="bold" textAlign="center" lineHeight={22}>Goals</Text>
    </Frame>
    <Frame name="Level sign" x={14} y={62} w={128} h={60}>
      <Rectangle name="Board" w={128} h={60} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "363cd268e876e365b2259bbb77ccd7620638a2d0"
        }
      ]} />
      <Rectangle name="You" x={10} y={18} w={36} h={36} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "bbc80e86d5df1d8b7c3f7722ba37ffc01759fed9"
        }
      ]} />
      <Text x={54} y={15} w={66} color="#33191F" size={21} font="Jersey 20" lineHeight={24}>Lv. 1</Text>
      <Rectangle name="Track" x={54} y={41} w={60} h={6} bg="#33191F38" rounded={2} />
    </Frame>
    <Frame name="Map style" x={328} y={480} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:layers" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Center on you" x={328} y={532} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:locate" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Text x={20} y={612} w={350} color="#FFF6E4" size={27} font="Jersey 20" textAlign="center" lineHeight={31}>Move to lift the fog</Text>
    <Text x={20} y={642} w={350} color="#E8D0BA" size={15} font="Signika" weight="medium" textAlign="center" lineHeight={20}>Places you discover stay visible.</Text>
    <Frame name="Play" x={20} y={668} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:play" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Play</Text>
    </Frame>
    <Text x={20} y={727} w={350} color="#E8D0BA" size={12} font="Signika" weight="medium" textAlign="center" lineHeight={16}>© OpenStreetMap  ·  © OpenMapTiles  ·  OpenFreeMap</Text>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
  <Frame name="03 · How are you moving?" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f0e3445b7c4707a26ee2945e319720d35bd307bf"
      }
    ]} />
    <Frame name="Leather pack" y={430} w={390} h={414}>
      <Rectangle name="Leather" y={24} w={390} h={390} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9dfdb2a3de4ee00aa4667461537076180a602904"
        }
      ]} />
    </Frame>
    <Text x={20} y={462} w={350} color="#FFF6E4" size={29} font="Jersey 20" textAlign="center" lineHeight={33}>How are you moving?</Text>
    <Text x={20} y={493} w={350} color="#E8D0BA" size={15} font="Signika" weight="medium" textAlign="center" lineHeight={20}>The mode stays fixed for this adventure.</Text>
    <Frame name="Walk" x={20} y={520} w={110} h={104} bg="#6E4227" stroke="#FFCE51" strokeWidth={2} rounded={12}>
      <Rectangle name="Walk" x={31} y={14} w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b3c93dbdc1293f7b046a88a2857a4125247d5e75"
        }
      ]} />
      <Text y={70} w={110} color="#FFF6E4" size={17} font="Signika" weight="bold" textAlign="center" lineHeight={22}>Walk</Text>
    </Frame>
    <Frame name="Run" x={140} y={520} w={110} h={104} bg="#4E2E1C" stroke="#4E2E1C" strokeWidth={2} rounded={12}>
      <Rectangle name="Run" x={31} y={14} w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "ff1b872750e065564a13b821b95367eb78705288"
        }
      ]} />
      <Text y={70} w={110} color="#FFF6E4" size={17} font="Signika" weight="bold" textAlign="center" lineHeight={22}>Run</Text>
    </Frame>
    <Frame name="Cycle" x={260} y={520} w={110} h={104} bg="#4E2E1C" stroke="#4E2E1C" strokeWidth={2} rounded={12}>
      <Rectangle name="Cycle" x={31} y={14} w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "a1476d84d3b2b4c811f257c7a6102703a93dfc9d"
        }
      ]} />
      <Text y={70} w={110} color="#FFF6E4" size={17} font="Signika" weight="bold" textAlign="center" lineHeight={22}>Cycle</Text>
    </Frame>
    <Frame name="Start walk" x={20} y={634} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:play" size={20} color="#141821" />
      <Text color="#141821" size={18} font="Signika" weight="bold" lineHeight={23}>Start walk</Text>
    </Frame>
    <Frame name="Cancel" x={20} y={686} flex="row" w={350} h={40} justify="center" items="center">
      <Text color="#FFF6E4" size={16} font="Signika" weight="bold" lineHeight={21}>Cancel</Text>
    </Frame>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
    <Text name="Map credits" x={20} y={727} w={350} color="#E8D0BA" size={12} font="Signika" weight="medium" textAlign="center" lineHeight={16}>© OpenStreetMap  ·  © OpenMapTiles  ·  OpenFreeMap</Text>
  </Frame>
  <Frame name="04 · Finding you" w={390} h={844} bg="#3A2219" rounded={44} overflow="hidden">
    <Rectangle name="Map" w={390} h={844} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f0e3445b7c4707a26ee2945e319720d35bd307bf"
      }
    ]} />
    <Frame name="Leather pack" y={560} w={390} h={284}>
      <Rectangle name="Leather" y={24} w={390} h={260} bg="#3A2219" />
      <Rectangle name="Flap" x={-1} w={392} h={32} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "9dfdb2a3de4ee00aa4667461537076180a602904"
        }
      ]} />
    </Frame>
    <Frame name="Map style" x={328} y={452} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:layers" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Frame name="Center on you" x={328} y={504} w={48} h={48}>
      <Rectangle name="Brass" w={48} h={48} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "c05401dae5d590641d5111ae85b7c8b6e7d814b5"
        }
      ]} />
      <Icon name="lucide:locate" x={13} y={13} size={22} color="#FFF6E4" />
    </Frame>
    <Rectangle name="Compass" x={24} y={598} w={52} h={52} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "960f6c3ed4cd001701b9a2f84e60a6760fe47059"
      }
    ]} />
    <Text x={92} y={596} w={270} color="#FFF6E4" size={27} font="Jersey 20" lineHeight={31}>Finding GPS</Text>
    <Text x={92} y={628} w={270} color="#E8D0BA" size={15} font="Signika" weight="medium" lineHeight={20}>Recording hasn’t started.</Text>
    <Frame name="Cancel GPS search" x={20} y={668} flex="row" w={350} h={52} gap={10} justify="center" items="center" bg="#6E4227" rounded={14}>
      <Text color="#FFF6E4" size={18} font="Signika" weight="bold" lineHeight={23}>Cancel GPS search</Text>
    </Frame>
    <Text x={20} y={727} w={350} color="#E8D0BA" size={12} font="Signika" weight="medium" textAlign="center" lineHeight={16}>© OpenStreetMap  ·  © OpenMapTiles  ·  OpenFreeMap</Text>
    <Frame name="Tab bar" x={12} y={752} flex="row" w={366} h={64} justify="between" items="center" py={0} px={6} bg="#1D304D" rounded={32}>
      <Frame name="Map" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:map" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={13} font="Signika" weight={600} lineHeight={16}>Map</Text>
      </Frame>
      <Frame name="Activity" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Activity</Text>
      </Frame>
      <Frame name="Frontier" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:mountain" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Frontier</Text>
      </Frame>
      <Frame name="Guild" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:shield" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Guild</Text>
      </Frame>
      <Frame name="Profile" flex="col" h={56} w={70} gap={3} justify="center" items="center">
        <Icon name="lucide:user" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={13} font="Signika" weight={600} lineHeight={16}>Profile</Text>
      </Frame>
    </Frame>
    <Frame name="Rod" w={390} h={76}>
      <Rectangle name="Wood above the rod" w={390} h={52} bg="#28160F" />
      <Rectangle name="Rod" x={-1} y={50} w={392} h={24} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "6533d8b4d3509f7a79ebe4f0361925586190cb22"
        }
      ]} />
      <Text x={40} y={17} color="#FFF6E4" size={16} weight="bold">9:41</Text>
      <Rectangle name="Island" x={132} y={11} w={126} h={36} bg="#000000" rounded={18} />
      <Frame name="Signals" x={294} y={19} flex="row" gap={5} items="center">
        <Icon name="ph:cell-signal-full-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:wifi-high-bold" size={17} color="#FFF6E4" />
        <Icon name="ph:battery-full-fill" size={21} color="#FFF6E4" />
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={831} w={134} h={5} bg="#FFFFFF" rounded={3} />
  </Frame>
</Frame>