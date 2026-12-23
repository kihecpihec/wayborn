<Frame name="C · Tent, chest, unicorn and settings" y={2000} flex="row" gap={60}>
  <Frame name="16 · Appearance" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Your tent" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "082cbc045cfb1177280149c799a88ae64bcb8947"
      }
    ]} />
    <Rectangle name="Reflection" x={48} y={252} w={63} h={78} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} opacity={0.55} />
    <Rectangle name="Your character" x={157} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Customize</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={100} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Appearance" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Appearance</Text>
      </Frame>
      <Frame name="Equipment" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Equipment</Text>
      </Frame>
      <Frame name="Backdrops" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Backdrops</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={422} flex="row" w={350} h={44} items="center" p={3} bg="#472D3E" rounded={14}>
      <Frame name="Body" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Body</Text>
      </Frame>
      <Frame name="Hair" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#472D3E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Hair</Text>
      </Frame>
      <Frame name="Face" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#472D3E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Face</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={476} flex="row" w={350} h={44} items="center" p={3} bg="#472D3E" rounded={14}>
      <Frame name="Masculine" flex="row" w={172} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Masculine</Text>
      </Frame>
      <Frame name="Feminine" flex="row" w={172} h={38} justify="center" items="center" bg="#472D3E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Feminine</Text>
      </Frame>
    </Frame>
    <Text x={20} y={540} color="#F9FAFF" size={17} weight={800} lineHeight={22}>Skin tone</Text>
    <Frame name="Skin tones" x={14} y={572} flex="row" w={362} h={56} justify="between" items="center">
      <Frame name="Tone 1" flex="row" w={52} h={52} justify="center" items="center" bg="#33202E" stroke="#33202E" strokeWidth={3} rounded={26}>
        <Rectangle name="Color" w={38} h={38} bg="#FBD3A8" rounded={19} />
      </Frame>
      <Frame name="Tone 2" flex="row" w={52} h={52} justify="center" items="center" bg="#33202E" stroke="#FFCE51" strokeWidth={3} rounded={26}>
        <Rectangle name="Color" w={38} h={38} bg="#F0B584" rounded={19} />
      </Frame>
      <Frame name="Tone 3" flex="row" w={52} h={52} justify="center" items="center" bg="#33202E" stroke="#33202E" strokeWidth={3} rounded={26}>
        <Rectangle name="Color" w={38} h={38} bg="#C98A5E" rounded={19} />
      </Frame>
      <Frame name="Tone 4" flex="row" w={52} h={52} justify="center" items="center" bg="#33202E" stroke="#33202E" strokeWidth={3} rounded={26}>
        <Rectangle name="Color" w={38} h={38} bg="#A5643F" rounded={19} />
      </Frame>
      <Frame name="Tone 5" flex="row" w={52} h={52} justify="center" items="center" bg="#33202E" stroke="#33202E" strokeWidth={3} rounded={26}>
        <Rectangle name="Color" w={38} h={38} bg="#77452C" rounded={19} />
      </Frame>
      <Frame name="Tone 6" flex="row" w={52} h={52} justify="center" items="center" bg="#33202E" stroke="#33202E" strokeWidth={3} rounded={26}>
        <Rectangle name="Color" w={38} h={38} bg="#54301F" rounded={19} />
      </Frame>
    </Frame>
    <Frame name="Save appearance" x={20} y={684} flex="row" w={244} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:check" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Save appearance</Text>
    </Frame>
    <Frame name="Reset" x={274} y={684} flex="row" w={96} h={50} gap={10} justify="center" items="center" bg="#472D3E" rounded={14}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Reset</Text>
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
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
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
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="17 · Equipment" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Your tent" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ad60bf7d580112c5e40278ba67429bc19f630e12"
      }
    ]} />
    <Rectangle name="Trail jacket on the rail" x={21} y={230} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "75ccaf4238122b86fa840005f1b72497d5402a68"
      }
    ]} />
    <Rectangle name="Ranger coat on the rail" x={77} y={230} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b55fe5cdbb00d685ef0dcc4ae2016389689fe45d"
      }
    ]} />
    <Rectangle name="Your character in the jacket" x={157} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e45ba3982707222fcaa5e5925b96e5c98e4a833a"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Customize</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={100} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Appearance" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Appearance</Text>
      </Frame>
      <Frame name="Equipment" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Equipment</Text>
      </Frame>
      <Frame name="Backdrops" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Backdrops</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={422} flex="row" w={350} h={44} items="center" p={3} bg="#472D3E" rounded={14}>
      <Frame name="Head" flex="row" w={86} h={38} justify="center" items="center" bg="#472D3E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Head</Text>
      </Frame>
      <Frame name="Outfit" flex="row" w={86} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Outfit</Text>
      </Frame>
      <Frame name="Pack" flex="row" w={86} h={38} justify="center" items="center" bg="#472D3E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Pack</Text>
      </Frame>
      <Frame name="Pet" flex="row" w={86} h={38} justify="center" items="center" bg="#472D3E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Pet</Text>
      </Frame>
    </Frame>
    <Frame name="Trail jacket" x={20} y={480} w={110} h={112}>
      <Frame name="Tile" flex="row" w={110} h={86} justify="center" items="center" bg="#472D3E" rounded={12}>
        <Rectangle name="Item" w={60} h={60} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "75ccaf4238122b86fa840005f1b72497d5402a68"
          }
        ]} />
      </Frame>
      <Frame name="Name" y={92} flex="row" w={110} h={18} justify="center">
        <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Trail jacket</Text>
      </Frame>
    </Frame>
    <Frame name="Ranger coat" x={140} y={480} w={110} h={112}>
      <Frame name="Tile" flex="row" w={110} h={86} justify="center" items="center" bg="#472D3E" rounded={12}>
        <Rectangle name="Item" w={60} h={60} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "b55fe5cdbb00d685ef0dcc4ae2016389689fe45d"
          }
        ]} />
      </Frame>
      <Frame name="Name" y={92} flex="row" w={110} h={18} justify="center">
        <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Ranger coat</Text>
      </Frame>
    </Frame>
    <Frame name="Ridgeline jacket" x={260} y={480} w={110} h={112}>
      <Frame name="Tile" flex="row" w={110} h={86} justify="center" items="center" bg="#6A4258" rounded={12}>
        <Rectangle name="Item" w={84} h={84} fills={[
          {
            type: "IMAGE",
            visible: true,
            opacity: 1,
            color: { r: 0, g: 0, b: 0, a: 1 },
            imageScaleMode: "FILL",
            imageHash: "88ed6b4a8a12f3bbbbf28259a52d6d00f8b4dc3b"
          }
        ]} />
      </Frame>
      <Icon name="lucide:circle-check" size={20} color="#FFCE51" />
      <Frame name="Name" y={92} flex="row" w={110} h={18} justify="center">
        <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>Ridgeline jacket</Text>
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={20} y={608} w={350} h={1} bg="#5A3A4A" />
    <Frame name="Shop" x={20} y={614} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:store" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Shop</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Frame name="Save appearance" x={20} y={684} flex="row" w={244} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:check" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Save appearance</Text>
    </Frame>
    <Frame name="Reset" x={274} y={684} flex="row" w={96} h={50} gap={10} justify="center" items="center" bg="#472D3E" rounded={14}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Reset</Text>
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
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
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
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="18 · Backdrops" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp at Beacon Bay" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "77705c8bae0fb39f29983f2de5e3271724da2fc4"
      }
    ]} />
    <Rectangle name="Loopkeeper" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Wayfarer" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Pathfinder" x={13} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Triple compass" x={74} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Unicorn" x={241} y={276} w={112} h={108} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Customize</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={100} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Appearance" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Appearance</Text>
      </Frame>
      <Frame name="Equipment" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Equipment</Text>
      </Frame>
      <Frame name="Backdrops" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Backdrops</Text>
      </Frame>
    </Frame>
    <Frame name="Backdrop" x={20} y={418} flex="row" w={350} h={28} justify="between" items="center">
      <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>Beacon Bay</Text>
      <Text color="#FFCE51" weight={800} lineHeight={18}>Preview</Text>
    </Frame>
    <Frame name="Sunward Vale" x={20} y={460} w={110} h={96}>
      <Rectangle name="View" w={110} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "a10f7ae0d47dcd94328702c5ef1ace4e57e941a3"
        }
      ]} stroke="#5A3A4A" rounded={10} />
      <Frame name="Name" y={71} flex="row" w={110} h={18} justify="center">
        <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Sunward Vale</Text>
      </Frame>
    </Frame>
    <Frame name="Beacon Bay" x={140} y={460} w={110} h={96}>
      <Rectangle name="View" w={110} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "d8230dd2c10fa81e50205afcfe33f63d8c5ef9d3"
        }
      ]} stroke="#FFCE51" strokeWidth={3} rounded={10} />
      <Frame name="Name" y={71} flex="row" w={110} h={18} justify="center">
        <Text color="#FFCE51" size={13} weight="bold" lineHeight={17}>Beacon Bay</Text>
      </Frame>
    </Frame>
    <Frame name="Frostveil" x={260} y={460} w={110} h={96}>
      <Rectangle name="View" w={110} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "de81bd7c249cd818d871a43260de232a3317fcea"
        }
      ]} stroke="#5A3A4A" rounded={10} />
      <Frame name="Locked" x={82} y={5} flex="row" w={24} h={24} justify="center" items="center" bg="#33202E" rounded={12}>
        <Icon name="lucide:lock" size={13} color="#F9FAFF" />
      </Frame>
      <Frame name="Name" y={71} flex="row" w={110} h={18} justify="center">
        <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Frostveil</Text>
      </Frame>
    </Frame>
    <Frame name="Petal Crossing" x={20} y={568} w={110} h={96}>
      <Rectangle name="View" w={110} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "dbfd62313777b40f7c12eaf1f3635ffff62e5c35"
        }
      ]} stroke="#5A3A4A" rounded={10} />
      <Frame name="Locked" x={82} y={5} flex="row" w={24} h={24} justify="center" items="center" bg="#33202E" rounded={12}>
        <Icon name="lucide:lock" size={13} color="#F9FAFF" />
      </Frame>
      <Frame name="Name" y={71} flex="row" w={110} h={18} justify="center">
        <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Petal Crossing</Text>
      </Frame>
    </Frame>
    <Frame name="Honeywind Hill" x={140} y={568} w={110} h={96}>
      <Rectangle name="View" w={110} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "ff0a367c18b050d4044d9d76630a06e6eb3dc728"
        }
      ]} stroke="#5A3A4A" rounded={10} />
      <Frame name="Locked" x={82} y={5} flex="row" w={24} h={24} justify="center" items="center" bg="#33202E" rounded={12}>
        <Icon name="lucide:lock" size={13} color="#F9FAFF" />
      </Frame>
      <Frame name="Name" y={71} flex="row" w={110} h={18} justify="center">
        <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Honeywind Hill</Text>
      </Frame>
    </Frame>
    <Frame name="Prism Hollow" x={260} y={568} w={110} h={96}>
      <Rectangle name="View" w={110} h={64} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "60fd7b7c62b76cbe39369344dac4fa4ad7c1a3f7"
        }
      ]} stroke="#5A3A4A" rounded={10} />
      <Frame name="Locked" x={82} y={5} flex="row" w={24} h={24} justify="center" items="center" bg="#33202E" rounded={12}>
        <Icon name="lucide:lock" size={13} color="#F9FAFF" />
      </Frame>
      <Frame name="Name" y={71} flex="row" w={110} h={18} justify="center">
        <Text color="#F9FAFF" size={13} weight="bold" lineHeight={17}>Prism Hollow</Text>
      </Frame>
    </Frame>
    <Frame name="Save appearance" x={20} y={684} flex="row" w={244} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:check" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Save appearance</Text>
    </Frame>
    <Frame name="Reset" x={274} y={684} flex="row" w={96} h={50} gap={10} justify="center" items="center" bg="#472D3E" rounded={14}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Reset</Text>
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
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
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
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="19 · Locked backdrop" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Camp at Prism Hollow" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "3b839e012bee88141e0747acaa2bf4f7a7a733e8"
      }
    ]} />
    <Rectangle name="Loopkeeper" x={13} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
      }
    ]} />
    <Rectangle name="Wayfarer" x={74} y={207} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "630e48366d28019426ab55b1888d5f2ab9ff63bc"
      }
    ]} />
    <Rectangle name="Pathfinder" x={13} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "cb746c5e45132ebfd0b3ed3ee534ae7b27370cec"
      }
    ]} />
    <Rectangle name="Triple compass" x={74} y={275} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "2c6e9953965544cc1989a5d9984e152752cd0e65"
      }
    ]} />
    <Rectangle name="Your character" x={149} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "71f3c5c8f2ca87d5dac448ff5d04f1f05b8ffd39"
      }
    ]} />
    <Rectangle name="Unicorn" x={241} y={276} w={112} h={108} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "4d568e2b42e3179d52badd23dd821b61be210e7d"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Customize</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={100} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Appearance" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Appearance</Text>
      </Frame>
      <Frame name="Equipment" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Equipment</Text>
      </Frame>
      <Frame name="Backdrops" flex="row" w={114.66666666666667} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Backdrops</Text>
      </Frame>
    </Frame>
    <Frame name="Backdrop" x={20} y={424} flex="row" w={350} h={28} justify="between" items="center">
      <Text color="#F9FAFF" size={19} weight={800} lineHeight={25}>Prism Hollow</Text>
      <Frame name="Locked" flex="row" gap={6} items="center">
        <Icon name="lucide:lock" size={15} color="#E3C4C0" />
        <Text color="#E3C4C0" weight="bold" lineHeight={18}>Locked</Text>
      </Frame>
    </Frame>
    <Text x={20} y={464} color="#E3C4C0" size={15} weight={600} lineHeight={20}>Preview only. Sunward Vale is still equipped.</Text>
    <Frame name="Loopkeeper" x={20} y={510} w={350} h={92} bg="#472D3E" rounded={16}>
      <Rectangle name="Emblem" x={16} y={16} w={60} h={60} fills={[
        {
          type: "IMAGE",
          visible: true,
          opacity: 1,
          color: { r: 0, g: 0, b: 0, a: 1 },
          imageScaleMode: "FILL",
          imageHash: "b4696e23e151ae8d30da9d686c83f9ed8ef5301a"
        }
      ]} />
      <Text x={90} y={18} color="#F9FAFF" size={17} weight={800} lineHeight={22}>Loopkeeper</Text>
      <Text x={90} y={42} color="#E3C4C0" weight={600} lineHeight={18}>19 / 20 days</Text>
      <Rectangle name="Track" x={90} y={68} w={220} h={8} bg="#5A3A4A" rounded={4} />
      <Rectangle name="Progress" x={90} y={68} w={209} h={8} bg="#FFCE51" rounded={4} />
      <Icon name="lucide:chevron-right" size={20} color="#E3C4C0" />
    </Frame>
    <Frame name="View mastery" x={20} y={684} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:award" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>View mastery</Text>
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
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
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
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="20 · Appearance not saved" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Your tent" x={-1} w={392} h={424} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "ad60bf7d580112c5e40278ba67429bc19f630e12"
      }
    ]} />
    <Rectangle name="Trail jacket on the rail" x={21} y={230} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "75ccaf4238122b86fa840005f1b72497d5402a68"
      }
    ]} />
    <Rectangle name="Ranger coat on the rail" x={77} y={230} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b55fe5cdbb00d685ef0dcc4ae2016389689fe45d"
      }
    ]} />
    <Rectangle name="Your character in the jacket" x={157} y={284} w={84} h={104} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "e45ba3982707222fcaa5e5925b96e5c98e4a833a"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Appearance not saved</Text>
      </Frame>
    </Frame>
    <Frame name="Message" x={20} y={448} w={350} h={84} bg="#472D3E" rounded={16}>
      <Icon name="lucide:cloud-off" size={22} color="#FFD9B0" />
      <Text x={54} y={20} color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Your saved look hasn’t changed.</Text>
      <Text x={54} y={43} color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Reconnect and try again.</Text>
    </Frame>
    <Frame name="Try again" x={20} y={564} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#FFCE51" rounded={14}>
      <Icon name="lucide:refresh-cw" size={20} color="#141821" />
      <Text color="#141821" size={16} weight={800} lineHeight={21}>Try again</Text>
    </Frame>
    <Frame name="Discard preview" x={20} y={626} flex="row" w={350} h={50} gap={10} justify="center" items="center" bg="#472D3E" rounded={14}>
      <Text color="#F9FAFF" size={16} weight={800} lineHeight={21}>Discard preview</Text>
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
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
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
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="21 · Collection" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Rectangle name="Open chest" x={-1} w={392} h={328} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "f7602665f1e87d1c4f0ef58eb4f22f602a6bd1a4"
      }
    ]} />
    <Rectangle name="Field satchel" x={66} y={166} w={68} h={68} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b2e33713a89dfe5ff5f9a9f624646fff2c3bc235"
      }
    ]} />
    <Rectangle name="Ranger coat" x={148} y={182} w={60} h={60} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "b55fe5cdbb00d685ef0dcc4ae2016389689fe45d"
      }
    ]} />
    <Rectangle name="Ridgeline hat" x={222} y={176} w={84} h={84} fills={[
      {
        type: "IMAGE",
        visible: true,
        opacity: 1,
        color: { r: 0, g: 0, b: 0, a: 1 },
        imageScaleMode: "FILL",
        imageHash: "d5597113d870f097a50417343b98e1f63904ea3b"
      }
    ]} />
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Collection</Text>
      </Frame>
    </Frame>
    <Frame name="Sections" x={20} y={100} flex="row" w={350} h={44} items="center" p={3} bg="#33202E" rounded={14}>
      <Frame name="Equipment" flex="row" w={172} h={38} justify="center" items="center" bg="#6A4258" rounded={11}>
        <Text color="#F9FAFF" size={15} weight="bold" lineHeight={20}>Equipment</Text>
      </Frame>
      <Frame name="Honors" flex="row" w={172} h={38} justify="center" items="center" bg="#33202E" rounded={11}>
        <Text color="#E3C4C0" size={15} weight="bold" lineHeight={20}>Honors</Text>
      </Frame>
    </Frame>
    <Text x={20} y={336} color="#F9FAFF" size={19} weight={800} lineHeight={25}>Level rewards</Text>
    <Frame name="Field satchel" x={20} y={368} flex="row" w={350} h={50} justify="between" items="center">
      <Frame name="Label" flex="row" gap={12} items="center">
        <Frame name="Art" flex="row" w={46} h={46} justify="center" items="center">
          <Rectangle name="Icon" w={51} h={51} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "b2e33713a89dfe5ff5f9a9f624646fff2c3bc235"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Field satchel</Text>
        </Frame>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#88EDC0" weight="bold" lineHeight={18}>Owned</Text>
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={78} y={419} w={292} h={1} bg="#5A3A4A" />
    <Frame name="Ranger coat" x={20} y={421} flex="row" w={350} h={50} justify="between" items="center">
      <Frame name="Label" flex="row" gap={12} items="center">
        <Frame name="Art" flex="row" w={46} h={46} justify="center" items="center">
          <Rectangle name="Icon" w={45} h={45} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "b55fe5cdbb00d685ef0dcc4ae2016389689fe45d"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Ranger coat</Text>
        </Frame>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#88EDC0" weight="bold" lineHeight={18}>Owned</Text>
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={78} y={472} w={292} h={1} bg="#5A3A4A" />
    <Frame name="Ridgeline hat" x={20} y={474} flex="row" w={350} h={50} justify="between" items="center">
      <Frame name="Label" flex="row" gap={12} items="center">
        <Frame name="Art" flex="row" w={46} h={46} justify="center" items="center">
          <Rectangle name="Icon" w={63} h={63} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "d5597113d870f097a50417343b98e1f63904ea3b"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Ridgeline hat</Text>
        </Frame>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#88EDC0" weight="bold" lineHeight={18}>Owned</Text>
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={78} y={525} w={292} h={1} bg="#5A3A4A" />
    <Frame name="Ridgeline jacket" x={20} y={527} flex="row" w={350} h={50} justify="between" items="center">
      <Frame name="Label" flex="row" gap={12} items="center">
        <Frame name="Art" flex="row" w={46} h={46} justify="center" items="center">
          <Rectangle name="Icon" w={63} h={63} fills={[
            {
              type: "IMAGE",
              visible: true,
              opacity: 1,
              color: { r: 0, g: 0, b: 0, a: 1 },
              imageScaleMode: "FILL",
              imageHash: "88ed6b4a8a12f3bbbbf28259a52d6d00f8b4dc3b"
            }
          ]} />
        </Frame>
        <Frame name="Text" flex="col" gap={1}>
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Ridgeline jacket</Text>
        </Frame>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Text color="#FFCE51" weight="bold" lineHeight={18}>Level 20</Text>
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={20} y={580} w={350} h={1} bg="#5A3A4A" />
    <Frame name="Mastery gear" x={20} y={586} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:award" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Mastery gear</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={635} w={315} h={1} bg="#5A3A4A" />
    <Frame name="More equipment" x={20} y={637} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:backpack" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>More equipment</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
      </Frame>
    </Frame>
    <Rectangle name="Rule" x={55} y={686} w={315} h={1} bg="#5A3A4A" />
    <Frame name="All level rewards" x={20} y={688} flex="row" w={350} h={48} justify="between" items="center">
      <Frame name="Label" flex="row" gap={14} items="center">
        <Icon name="lucide:map" size={21} color="#FFD9B0" />
        <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>All level rewards</Text>
      </Frame>
      <Frame name="Value" flex="row" gap={8} items="center">
        <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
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
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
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
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
  <Frame name="24 · Settings" w={390} h={844} bg="#33202E" rounded={44} overflow="hidden">
    <Frame name="Header" x={12} y={52} flex="row" w={358} h={44} justify="between" items="center">
      <Frame name="Title" flex="row" gap={2} items="center">
        <Frame name="Back" flex="row" w={44} h={44} justify="center" items="center">
          <Icon name="lucide:chevron-left" size={26} color="#F9FAFF" />
        </Frame>
        <Text color="#F9FAFF" size={24} weight={800} lineHeight={31}>Settings</Text>
      </Frame>
    </Frame>
    <Frame name="Account row" y={112} w={390} h={68}>
      <Frame name="Account" x={20} y={6} flex="row" w={350} h={56} justify="between" items="center">
        <Frame name="Label" flex="row" gap={14} items="center">
          <Icon name="lucide:user" size={21} color="#FFD9B0" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Account</Text>
        </Frame>
        <Frame name="Value" flex="row" gap={8} items="center">
          <Text color="#E3C4C0" weight="bold" lineHeight={18}>Trailkeeper</Text>
          <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={55} y={67} w={315} h={1} bg="#5A3A4A" />
    </Frame>
    <Frame name="Specialization row" y={180} w={390} h={68}>
      <Frame name="Specialization" x={20} y={6} flex="row" w={350} h={56} justify="between" items="center">
        <Frame name="Label" flex="row" gap={14} items="center">
          <Icon name="lucide:compass" size={21} color="#FFD9B0" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Specialization</Text>
        </Frame>
        <Frame name="Value" flex="row" gap={8} items="center">
          <Text color="#E3C4C0" weight="bold" lineHeight={18}>Walker</Text>
          <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={55} y={67} w={315} h={1} bg="#5A3A4A" />
    </Frame>
    <Frame name={"Map & display row"} y={248} w={390} h={68}>
      <Frame name={"Map & display"} x={20} y={6} flex="row" w={350} h={56} justify="between" items="center">
        <Frame name="Label" flex="row" gap={14} items="center">
          <Icon name="lucide:map" size={21} color="#FFD9B0" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>{"Map & display"}</Text>
        </Frame>
        <Frame name="Value" flex="row" gap={8} items="center">
          <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={55} y={67} w={315} h={1} bg="#5A3A4A" />
    </Frame>
    <Frame name="Activity sharing row" y={316} w={390} h={68}>
      <Frame name="Activity sharing" x={20} y={6} flex="row" w={350} h={56} justify="between" items="center">
        <Frame name="Label" flex="row" gap={14} items="center">
          <Icon name="lucide:users" size={21} color="#FFD9B0" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Activity sharing</Text>
        </Frame>
        <Frame name="Value" flex="row" gap={8} items="center">
          <Text color="#E3C4C0" weight="bold" lineHeight={18}>Friends</Text>
          <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={55} y={67} w={315} h={1} bg="#5A3A4A" />
    </Frame>
    <Frame name="Standings row" y={384} w={390} h={68}>
      <Frame name="Standings" x={20} y={6} flex="row" w={350} h={56} justify="between" items="center">
        <Frame name="Label" flex="row" gap={14} items="center">
          <Icon name="lucide:trophy" size={21} color="#FFD9B0" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Standings</Text>
        </Frame>
        <Frame name="Value" flex="row" gap={8} items="center">
          <Text color="#E3C4C0" weight="bold" lineHeight={18}>Local only</Text>
          <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={55} y={67} w={315} h={1} bg="#5A3A4A" />
    </Frame>
    <Frame name="Notifications row" y={452} w={390} h={68}>
      <Frame name="Notifications" x={20} y={6} flex="row" w={350} h={56} justify="between" items="center">
        <Frame name="Label" flex="row" gap={14} items="center">
          <Icon name="lucide:bell" size={21} color="#FFD9B0" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Notifications</Text>
        </Frame>
        <Frame name="Value" flex="row" gap={8} items="center">
          <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={55} y={67} w={315} h={1} bg="#5A3A4A" />
    </Frame>
    <Frame name="Blocked players row" y={520} w={390} h={68}>
      <Frame name="Blocked players" x={20} y={6} flex="row" w={350} h={56} justify="between" items="center">
        <Frame name="Label" flex="row" gap={14} items="center">
          <Icon name="lucide:ban" size={21} color="#FFD9B0" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Blocked players</Text>
        </Frame>
        <Frame name="Value" flex="row" gap={8} items="center">
          <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={55} y={67} w={315} h={1} bg="#5A3A4A" />
    </Frame>
    <Frame name="Location row" y={588} w={390} h={68}>
      <Frame name="Location" x={20} y={6} flex="row" w={350} h={56} justify="between" items="center">
        <Frame name="Label" flex="row" gap={14} items="center">
          <Icon name="lucide:map-pin" size={21} color="#FFD9B0" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Location</Text>
        </Frame>
        <Frame name="Value" flex="row" gap={8} items="center">
          <Text color="#E3C4C0" weight="bold" lineHeight={18}>Precise</Text>
          <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
        </Frame>
      </Frame>
      <Rectangle name="Rule" x={55} y={67} w={315} h={1} bg="#5A3A4A" />
    </Frame>
    <Frame name="Map data and licences row" y={656} w={390} h={68}>
      <Frame name="Map data and licences" x={20} y={6} flex="row" w={350} h={56} justify="between" items="center">
        <Frame name="Label" flex="row" gap={14} items="center">
          <Icon name="lucide:info" size={21} color="#FFD9B0" />
          <Text color="#F9FAFF" size={16} weight="bold" lineHeight={21}>Map data and licences</Text>
        </Frame>
        <Frame name="Value" flex="row" gap={8} items="center">
          <Icon name="lucide:chevron-right" size={18} color="#E3C4C0" />
        </Frame>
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
        <Icon name="lucide:footprints" size={22} color="#B8C9DD" />
        <Text color="#B8C9DD" size={12} weight="bold">Activity</Text>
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
        <Icon name="lucide:user" size={22} color="#88EDC0" />
        <Text color="#88EDC0" size={12} weight="bold">Profile</Text>
      </Frame>
    </Frame>
    <Rectangle name="Home indicator" x={128} y={830} w={134} h={5} bg="#F9FAFF" rounded={3} />
  </Frame>
</Frame>