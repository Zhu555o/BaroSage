# Barotrauma XML `[Serialize]` Schema Catalog

> Auto-generated from `data/index.db` by `npm run docs:update`. Do not edit manually.
> **Barotrauma:** `0ff1b799` (v1.15.40.0) · **LuaCs:** `0be8b9e8` (game v1.15.4.0, mod v1.0.0) · **BaroModDoc:** `393fa727` · **BaseBaroPlugin:** `19105acb` · **Vanilla Content XML:** not configured

Total indexed properties: **2,618** (**1,790** with official `description:` text).

> Vanilla Barotrauma `Content/` XMLs are not included in the git repository; these C# `[Serialize(...)]` attributes serve as the authoritative living XML schema even when `BAROTRAUMA_CONTENT_DIR` is unset.

## Summary by Category

| Category | Properties | Documented | Distinct Types |
| --- | ---: | ---: | ---: |
| `Affliction` | 43 | 40 | 3 |
| `EventAction` | 436 | 426 | 88 |
| `ItemComponent` | 764 | 597 | 81 |
| `Mission` | 6 | 0 | 1 |
| `Other` | 1,154 | 618 | 98 |
| `Prefab` | 215 | 109 | 10 |

## `Affliction` (showing 40 of 43)

| Owner Type | Property / XML Name | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `Affliction` | DivideByLimbCount (`dividebylimbcount`) | `bool` | `true` | Explosion damage is applied per each affected limb. Should this affliction damage be divided by the count of affected limbs (1-15) or applied in full… |
| `Affliction` | MultiplyByMaxVitality (`multiplybymaxvitality`) | `bool` | `false` | Is the damage relative to the max vitality (percentage) or absolute (normal) |
| `Affliction` | Probability (`probability`) | `float` | `1.0f` | The probability for the affliction to be applied. |
| `Effect` | ConvulseAmount (`convulseamount`) | `float` | `0f` | Multiplier for the convulsion/seizure effect on the character's ragdoll when this effect is active. |
| `Effect` | DialogFlag (`dialogflag`) | `Identifier` | `""` | Identifier used by AI to determine conversation lines to say when this effect is active. |
| `Effect` | GrainColor (`graincolor`) | `Color` | `"255,255,255,255"` | Radiation grain effect color. |
| `Effect` | MaxAfflictionOverlayAlphaMultiplier (`maxafflictionoverlayalphamultiplier`) | `float` | `1.0f` | Multiplier for the affliction overlay's opacity at this effect's highest strength. See the list of elements for more details. |
| `Effect` | MaxBodyTint (`maxbodytint`) | `Color` | `"0,0,0,0"` | Color to tint the affected character's entire body with at this effect's highest strength. The alpha channel is used to determine how much to tint th… |
| `Effect` | MaxBuffMultiplier (`maxbuffmultiplier`) | `float` | `1.0f` | Multiplier for every buff's decay rate at this effect's highest strength. Only applies to afflictions of class BuffDurationIncrease. |
| `Effect` | MaxChromaticAberration (`maxchromaticaberration`) | `float` | `0.0f` | Chromatic aberration effect strength at this effect's highest strength. |
| `Effect` | MaxFaceTint (`maxfacetint`) | `Color` | `"0,0,0,0"` | Color to tint the affected character's face with at this effect's highest strength. The alpha channel is used to determine how much to tint the chara… |
| `Effect` | MaxGrainStrength (`maxgrainstrength`) | `float` | `0.0f` | Radiation grain effect strength at this effect's highest strength. |
| `Effect` | MaxRadialDistort (`maxradialdistort`) | `float` | `0.0f` | Radial distortion effect strength at this effect's highest strength. |
| `Effect` | MaxResistance (`maxresistance`) | `float` | `0.0f` | The amount of resistance to the afflictions specified by ResistanceFor to apply at this effect's highest strength. |
| `Effect` | MaxScreenBlur (`maxscreenblur`) | `float` | `0.0f` | Blur effect strength at this effect's highest strength. |
| `Effect` | MaxScreenDistort (`maxscreendistort`) | `float` | `0.0f` | Generic distortion effect strength at this effect's highest strength. |
| `Effect` | MaxSkillMultiplier (`maxskillmultiplier`) | `float` | `1.0f` | Multiplier to apply to all of the affected character's skill levels at this effect's highest strength. |
| `Effect` | MaxSpeedMultiplier (`maxspeedmultiplier`) | `float` | `1.0f` | Multiplier to apply to the affected character's speed at this effect's highest strength. |
| `Effect` | MaxStrength (`maxstrength`) | `float` | `0.0f` | Maximum affliction strength for which this effect will be active. |
| `Effect` | MaxVitalityDecrease (`maxvitalitydecrease`) | `float` | `0.0f` | The amount of vitality that is lost at this effect's highest strength. |
| `Effect` | MinAfflictionOverlayAlphaMultiplier (`minafflictionoverlayalphamultiplier`) | `float` | `1.0f` | Multiplier for the affliction overlay's opacity at this effect's lowest strength. See the list of elements for more details. |
| `Effect` | MinBodyTint (`minbodytint`) | `Color` | `"0,0,0,0"` | Color to tint the affected character's entire body with at this effect's lowest strength. The alpha channel is used to determine how much to tint the… |
| `Effect` | MinBuffMultiplier (`minbuffmultiplier`) | `float` | `1.0f` | Multiplier for every buff's decay rate at this effect's lowest strength. Only applies to afflictions of class BuffDurationIncrease. |
| `Effect` | MinChromaticAberration (`minchromaticaberration`) | `float` | `0.0f` | Chromatic aberration effect strength at this effect's lowest strength. |
| `Effect` | MinFaceTint (`minfacetint`) | `Color` | `"0,0,0,0"` | Color to tint the affected character's face with at this effect's lowest strength. The alpha channel is used to determine how much to tint the charac… |
| `Effect` | MinGrainStrength (`mingrainstrength`) | `float` | `0.0f` | Radiation grain effect strength at this effect's lowest strength. |
| `Effect` | MinRadialDistort (`minradialdistort`) | `float` | `0.0f` | Radial distortion effect strength at this effect's lowest strength. |
| `Effect` | MinResistance (`minresistance`) | `float` | `0.0f` | The amount of resistance to the afflictions specified by ResistanceFor to apply at this effect's lowest strength. |
| `Effect` | MinScreenBlur (`minscreenblur`) | `float` | `0.0f` | Blur effect strength at this effect's lowest strength. |
| `Effect` | MinScreenDistort (`minscreendistort`) | `float` | `0.0f` | Generic distortion effect strength at this effect's lowest strength. |
| `Effect` | MinSkillMultiplier (`minskillmultiplier`) | `float` | `1.0f` | Multiplier to apply to all of the affected character's skill levels at this effect's lowest strength. |
| `Effect` | MinSpeedMultiplier (`minspeedmultiplier`) | `float` | `1.0f` | Multiplier to apply to the affected character's speed at this effect's lowest strength. |
| `Effect` | MinStrength (`minstrength`) | `float` | `0.0f` | Minimum affliction strength required for this effect to be active. |
| `Effect` | MinVitalityDecrease (`minvitalitydecrease`) | `float` | `0.0f` | The amount of vitality that is lost at this effect's lowest strength. |
| `Effect` | MultiplyByMaxVitality (`multiplybymaxvitality`) | `bool` | `false` | If set to true, MinVitalityDecrease and MaxVitalityDecrease represent a fraction of the affected character's maximum vitality, with 1 meaning 100%, i… |
| `Effect` | ScreenEffectFluctuationFrequency (`screeneffectfluctuationfrequency`) | `float` | `0.0f` | The maximum rate of fluctuation to apply to visual effects caused by this affliction effect. Effective fluctuation is proportional to the affliction'… |
| `Effect` | StrengthChange (`strengthchange`) | `float` | `0.0f` | How much the affliction's strength changes every second while this effect is active. |
| `Effect` | Tag (`tag`) | `Identifier` | `""` | Tag that enemy AI may use to target the affected character when this effect is active. |
| `Effect` | ThermalOverlayColor (`thermaloverlaycolor`) | `Color` | `"255,0,0,255"` | Color of the "thermal goggles overlay" enabled by the affliction. Only has an effect if {nameof(ThermalOverlayRange)} is larger than 0. |
| `Effect` | ThermalOverlayRange (`thermaloverlayrange`) | `float` | `0.0f` | Range of the "thermal goggles overlay" enabled by the affliction. |

_Use the `search_xml_schema` MCP tool to query all 43 properties in `Affliction`._

## `EventAction` (showing 60 of 436)

| Owner Type | Property / XML Name | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `AddScoreAction` | Amount (`amount`) | `int` | `1` | How much to add to the score? Can also be negative. |
| `AddScoreAction` | TargetTag (`targettag`) | `Identifier` | `""` | Tag of a target (character) whose team the score should be given to. |
| `AddScoreAction` | Team (`team`) | `CharacterTeamType` | `CharacterTeamType.None` | Which team's score to add to? Ignored if {nameof(TargetTag)} is set. |
| `AfflictionAction` | Affliction (`affliction`) | `Identifier` | `""` | Identifier of the affliction. |
| `AfflictionAction` | LimbType (`limbtype`) | `LimbType` | `LimbType.None` | Type of the limb(s) to apply the affliction on. Only valid if the affliction is limb-specific. |
| `AfflictionAction` | MultiplyByMaxVitality (`multiplybymaxvitality`) | `bool` | `false` | Should the strength be multiplied by the maximum vitality of the target? |
| `AfflictionAction` | Strength (`strength`) | `float` | `0.0f` | Strength of the affliction. |
| `AfflictionAction` | TargetTag (`targettag`) | `Identifier` | `""` | Tag of the character to apply the affliction on. |
| `CancelEventAction` | Identifier (`identifier`) | `Identifier` | `""` | Identifier of the event to cancel, if empty, cancels the event that this action is running on. |
| `CheckAfflictionAction` | AllowLimbAfflictions (`allowlimbafflictions`) | `bool` | `true` | When set to false, limb-specific afflictions are ignored when not checking a specific limb. |
| `CheckAfflictionAction` | Identifier (`identifier`) | `Identifier` | `""` | Identifier of the affliction. |
| `CheckAfflictionAction` | MinStrength (`minstrength`) | `float` | `0.0f` | Minimum strength of the affliction. If 0, the affliction must have a strength above 0 (= the affliction must exist). If larger than 0, the affliction… |
| `CheckAfflictionAction` | SourceCharacter (`sourcecharacter`) | `Identifier` | `""` | Tag referring to the character who caused the affliction. Can be used to require the affliction to be caused by a specific character. |
| `CheckAfflictionAction` | TargetLimb (`targetlimb`) | `LimbType` | `LimbType.None` | Only check afflictions on the specified limb type. |
| `CheckAfflictionAction` | TargetTag (`targettag`) | `Identifier` | `""` | Tag of the character to check. |
| `CheckConditionalAction` | ApplyTagToHull (`applytagtohull`) | `Identifier` | `""` | A tag to apply to the hull the target is currently in when the check succeeds. |
| `CheckConditionalAction` | ApplyTagToLinkedHulls (`applytagtolinkedhulls`) | `Identifier` | `""` | A tag to apply to the hull the target is currently in when the check succeeds, as well as all the hulls linked to it. |
| `CheckConditionalAction` | ApplyTagToTarget (`applytagtotarget`) | `Identifier` | `""` | Tag to apply to the target (or all targets if there's multiple) when the check succeeds. |
| `CheckConditionalAction` | FailIfTargetNotFound (`failiftargetnotfound`) | `bool` | `true` | Should the check fail if no targets matching the specified tag are found? |
| `CheckConditionalAction` | LogicalOperator (`logicaloperator`) | `PropertyConditional.LogicalOperatorType` | `PropertyConditional.LogicalOperatorType.Or` | Do all of the conditions need to be met, or is it enough if at least one is? Only valid if there are multiple conditionals. |
| `CheckConditionalAction` | TargetTag (`targettag`) | `Identifier` | `""` | Tag of the target to check. |
| `CheckConnectionAction` | ConnectedItemTag (`connecteditemtag`) | `Identifier` | `""` | Tag of the item the connection must be wired to. If omitted, it doesn't matter what the connection is wired to. |
| `CheckConnectionAction` | ConnectionName (`connectionname`) | `Identifier` | `""` | The name of the connection to check on the target item. |
| `CheckConnectionAction` | ItemTag (`itemtag`) | `Identifier` | `""` | Tag of the item to check. |
| `CheckConnectionAction` | MinAmount (`minamount`) | `int` | `1` | Minimum number of matching connections for the check to succeed. |
| `CheckConnectionAction` | OtherConnectionName (`otherconnectionname`) | `Identifier` | `""` | The name of the other connection the connection must be wired to. If omitted, it doesn't matter what the connection is wired to. |
| `CheckDataAction` | CheckAgainstMetadata (`checkagainstmetadata`) | `bool` | `false` | Performs the comparison against a metadata by identifier instead of a constant value. Meaning that you could for example check whether the value of "… |
| `CheckDataAction` | Condition (`condition`) | `string` | `""` | The condition that must be met for the check to succeed. Uses the same formatting as conditionals (for example, "gt 5.2", "true", "lt 10".) |
| `CheckDataAction` | ForceString (`forcestring`) | `bool` | `false` | Forces the comparison to use string instead of attempting to parse it as a boolean or a float first. Use this if you know the value is a string. |
| `CheckDataAction` | Identifier (`identifier`) | `Identifier` | `""` | Identifier of the data to check. |
| `CheckDifficultyAction` | MaxDifficulty (`maxdifficulty`) | `float` | `100.0f` | Maximum difficulty for the check to succeed. |
| `CheckDifficultyAction` | MinDifficulty (`mindifficulty`) | `float` | `0.0f` | Minimum difficulty for the check to succeed. |
| `CheckDifficultyAction` | TargetLocation (`targetlocation`) | `CheckLocationAction.Target` | `CheckLocationAction.Target.Default` | Whose difficulty to check. By default, the difficulty of the currently loaded level. MissionStartLocation and MissionEndLocation can only be used in … |
| `CheckFireAction` | CheckForConnectedSubmarines (`checkforconnectedsubmarines`) | `bool` | `false` | Should connected submarines also be checked for fires? |
| `CheckFireAction` | MinFireSize (`minfiresize`) | `float` | `1.0f` | The minimum required combined width of all active fires in a particular submarine for the check to pass. |
| `CheckFireAction` | SubmarineType (`submarinetype`) | `SubmarineType` | `SubmarineType.Player` | The type of the submarine that should be checked for fires. |
| `CheckItemAction` | Amount (`amount`) | `int` | `1` | The minimum number of matching items for the check to succeed. |
| `CheckItemAction` | ApplyTagToItem (`applytagtoitem`) | `Identifier` | `""` | Tag to apply to the found item(s) when the check succeeds. |
| `CheckItemAction` | ApplyTagToTarget (`applytagtotarget`) | `Identifier` | `""` | Tag to apply to the first target when the check succeeds. |
| `CheckItemAction` | CompareToInitialAmount (`comparetoinitialamount`) | `bool` | `false` | When enabled, the number of matching items is compared to the number of matching items there were at the start of the round. Only valid if RequiredCo… |
| `CheckItemAction` | HullTag (`hulltag`) | `Identifier` | `""` | Optional tag of a hull the target must be inside. |
| `CheckItemAction` | ItemContainerIndex (`itemcontainerindex`) | `int` | `-1` | Can be used to require the item to be in a specific ItemContainer of the target container. For example, the input slots of a fabricator (the first It… |
| `CheckItemAction` | ItemIdentifiers (`itemidentifiers`) | `string` | `""` | The target item must have one of these identifiers. |
| `CheckItemAction` | ItemTags (`itemtags`) | `string` | `""` | The target item must have at least one of these tags. |
| `CheckItemAction` | Recursive (`recursive`) | `bool` | `true` | If enabled, the doesn't need to be directly inside the container/character we're checking, but can be nested inside multiple containers (e.g. in a to… |
| `CheckItemAction` | RequireEquipped (`requireequipped`) | `bool` | `false` | Does the item need to be equipped for the check to succeed? |
| `CheckItemAction` | RequireWorn (`requireworn`) | `bool` | `false` | Does the item need to be worn for the check to succeed? |
| `CheckItemAction` | RequiredConditionalMatchPercentage (`requiredconditionalmatchpercentage`) | `float` | `100.0f` | What percentage of targets do the conditionals need to match for the check to succeed? |
| `CheckItemAction` | TargetTag (`targettag`) | `Identifier` | `""` | Either the tag of the item(s) we want to check, or a character/container the items are inside. |
| `CheckLocationAction` | MaxPopulationPercentage (`maxpopulationpercentage`) | `float` | `1.0f` | If set, the population of the current location needs to be below or equal to this value for the check to succeed. |
| `CheckLocationAction` | MinPopulationPercentage (`minpopulationpercentage`) | `float` | `-1.0f` | If set, the population of the current location needs to be above this value for the check to succeed. |
| `CheckLocationAction` | RequiredFaction (`requiredfaction`) | `Identifier` | `""` | If set, the faction of the current location needs to match this value. |
| `CheckLocationAction` | RequiredLocationType (`requiredlocationtype`) | `Identifier[]` | `""` | If set, the type of the location needs to match this value, or one of these values if several are given. |
| `CheckMissionAction` | MissionCount (`missioncount`) | `int` | `1` | Minimum number of matching missions for the check to succeed. |
| `CheckMissionAction` | MissionIdentifier (`missionidentifier`) | `Identifier` | `""` | Identifier of the mission. |
| `CheckMissionAction` | MissionState (`missionstate`) | `int` | `-1` | The state of the mission must be equal to this value for the check to succeed. |
| `CheckMissionAction` | MissionTag (`missiontag`) | `Identifier` | `""` | Tag of the mission. Ignored if MissionIdentifier is set. |
| `CheckMissionAction` | Type (`type`) | `MissionType` | `MissionType.Current` | Does the mission need to be currently active, selected for the next round or available. |
| `CheckModuleConstructionAction` | Category (`category`) | `Identifier` | `""` | Category of the module to check. |
| `CheckModuleConstructionAction` | Identifier (`identifier`) | `Identifier` | `""` | Identifier of the module to check. |

_Use the `search_xml_schema` MCP tool to query all 436 properties in `EventAction`._

## `ItemComponent` (showing 60 of 764)

| Owner Type | Property / XML Name | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `ArithmeticComponent` | ClampMax (`clampmax`) | `float` | `999999.0f` | The output of the item is restricted below this value. |
| `ArithmeticComponent` | ClampMin (`clampmin`) | `float` | `-999999.0f` | The output of the item is restricted above this value. |
| `BooleanOperatorComponent` | FalseOutput (`falseoutput`) | `string` | `"0"` | The signal sent when the condition is met (if empty, no signal is sent). |
| `BooleanOperatorComponent` | MaxOutputLength (`maxoutputlength`) | `int` | `200` | The maximum length of the output strings. Warning: Large values can lead to large memory usage or networking issues. |
| `BooleanOperatorComponent` | Output (`output`) | `string` | `"1"` | The signal sent when the condition is met. |
| `BooleanOperatorComponent` | TimeFrame (`timeframe`) | `float` | `0.0f` | The item sends the output if both inputs have received a non-zero signal within the timeframe. If set to 0, the inputs must receive a signal at the s… |
| `ButtonTerminal` | ActivatingItems (`activatingitems`) | `string` | `""` | Identifiers or tags of items that, when contained, allow the terminal buttons to be used. Multiple ones should be separated by commas. |
| `ButtonTerminal` | Signals (`signals`) | `string[]` | `new string[0]` | Signals sent when the corresponding buttons are pressed. |
| `CircuitBox` | Locked (`locked`) | `bool` | `false` | Locked circuit boxes can only be viewed and not interacted with. |
| `ColorComponent` | UseHSV (`usehsv`) | `bool` | `false` | When enabled makes the component translate the signal from HSV into RGB where red is the hue between 0 and 360, green is the saturation between 0 and… |
| `ConcatComponent` | MaxOutputLength (`maxoutputlength`) | `int` | `256` | The maximum length of the output string. Warning: Large values can lead to large memory usage or networking load. |
| `ConnectionPanel` | Locked (`locked`) | `bool` | `false` | Locked connection panels cannot be rewired in-game. |
| `Controller` | AllowPuttingInOtherCharacters (`allowputtinginothercharacters`) | `bool` | `false` | Can a character put another character into this controller by dragging them and selecting this controller? |
| `Controller` | AllowSelectingWhenSelectedByBot (`allowselectingwhenselectedbybot`) | `bool` | `true` | Can another character select this controller when a bot has already selected it? |
| `Controller` | AllowSelectingWhenSelectedByOther (`allowselectingwhenselectedbyother`) | `bool` | `true` | Can another character select this controller when another character has already selected it? |
| `Controller` | CanBeSelectedByCharacters (`canbeselectedbycharacters`) | `bool` | `true` | Can a character select this controller by themselves? |
| `Controller` | DrawUserBehind (`drawuserbehind`) | `bool` | `false` | Should the character using the item be drawn behind the item. |
| `Controller` | ForceUserToStayAttached (`forceusertostayattached`) | `bool` | `false` | If enabled, the user sticks to the position of this item even if the item moves. |
| `Controller` | HideAllItemComponentHUDs (`hideallitemcomponenthuds`) | `bool` | `false` | Should the HUDs of all item components in this item be hidden when a character is using this controller. |
| `Controller` | HideHUD (`hidehud`) | `bool` | `true` | Should the HUD (inventory, health bar, etc) be hidden when this item is selected. |
| `Controller` | IsSecondaryItem (`issecondaryitem`) | `bool` | `false` | If true, other items can be used simultaneously. |
| `Controller` | IsToggle (`istoggle`) | `bool` | `false` | When enabled, the item will continuously send out a signal and interacting with it will flip the signal (making the item behave like a switch). When … |
| `Controller` | KickOutCharacterMsg (`kickoutcharactermsg`) | `string` | `""` | Message displayed when there's a character inside this controller. |
| `Controller` | PutOtherCharacterMsg (`putothercharactermsg`) | `string` | `""` | Message displayed when you are putting a character into the controller. |
| `Controller` | RequirePower (`requirepower`) | `bool` | `false` | Does the Controller require power to function (= to send signals and move the camera focus to a connected item)? |
| `Controller` | SelectingKicksCharacterOut (`selectingkickscharacterout`) | `bool` | `false` | If a character selects this controller, but another character already has it selected, should it be kicked out? |
| `Controller` | SpawnItemOnSelected (`spawnitemonselected`) | `Identifier` | `""` | Spawns this item in the first available item container slot when a character selects this controller, if the item container is full, the character wi… |
| `Controller` | UsableIn (`usablein`) | `UseEnvironment` | `UseEnvironment.Both` | Can the item be selected in air, underwater or both. |
| `CustomInterface` | DisableWhenOperatedByOther (`disablewhenoperatedbyother`) | `bool` | `false` | Should the interface be disabled for other characters when someone is operating the item (= is the user of a Controller component of the item)? Can b… |
| `CustomInterface` | Labels (`labels`) | `string` | `""` | The texts displayed on the buttons/tickboxes, separated by commas. |
| `CustomInterface` | Signals (`signals`) | `string` | `""` | The signals sent when the buttons are pressed or the tickboxes checked, separated by commas. |
| `CustomInterfaceElement` | Label (`label`) | `string` | `""` | The text displayed on this button/tickbox. |
| `CustomInterfaceElement` | Signal (`signal`) | `string` | `"1"` | The signal sent out when this button is pressed or this tickbox checked. |
| `DelayComponent` | Delay (`delay`) | `float` | `1.0f` | How long the item delays the signals (in seconds). |
| `DelayComponent` | ResetWhenDifferentSignalReceived (`resetwhendifferentsignalreceived`) | `bool` | `false` | Should the component discard previously received signals when the incoming signal changes. |
| `DelayComponent` | ResetWhenSignalReceived (`resetwhensignalreceived`) | `bool` | `false` | Should the component discard previously received signals when a new one is received. |
| `DockingPort` | ApplyEffectsOnDocking (`applyeffectsondocking`) | `bool` | `true` | Should the OnUse StatusEffects trigger when docking (on vanilla docking ports these effects emit particles and play a sound).) |
| `DockingPort` | DistanceTolerance (`distancetolerance`) | `Vector2` | `"32.0,32.0"` | How close the docking port has to be to another port to dock. |
| `DockingPort` | DockedDistance (`dockeddistance`) | `float` | `32.0f` | How close together the docking ports are forced when docked. |
| `DockingPort` | ForceDockingDirection (`forcedockingdirection`) | `DirectionType` | `DirectionType.None` | Which direction the port is allowed to dock in. For example, "Top" would mean the port can dock to another port above it. Normally there's no need to… |
| `DockingPort` | IsHorizontal (`ishorizontal`) | `bool` | `true` | Is the port horizontal. |
| `DockingPort` | MainDockingPort (`maindockingport`) | `bool` | `false` | If set to true, this docking port is used when spawning the submarine docked to an outpost (if possible). |
| `DockingPort` | WasDocked (`wasdocked`) | `bool` | `false` | Was the docking port docked at the end of the previous round. |
| `Door` | BotsShouldKeepOpen (`botsshouldkeepopen`) | `bool` | `false` | If true, bots won't try to close this door behind them. |
| `Door` | ClosingSpeed (`closingspeed`) | `float` | `3.0f` | How quickly the door closes. |
| `Door` | HasIntegratedButtons (`hasintegratedbuttons`) | `bool` | `false` | If the door has integrated buttons, it can be opened by interacting with it directly (instead of using buttons wired to it). |
| `Door` | Impassable (`impassable`) | `bool` | `false` | Characters and items cannot pass through impassable doors. Useful for things such as ducts that should only let water and air through. |
| `Door` | IsOpen (`isopen`) | `bool` | `false` | Is the door currently open. |
| `Door` | OpeningSpeed (`openingspeed`) | `float` | `3.0f` | How quickly the door opens. |
| `Door` | ShadowScale (`shadowscale`) | `Vector2` | `"1,1"` | The scale of the shadow-casting area of the door (relative to the actual size of the door). |
| `Door` | Stuck (`stuck`) | `float` | `0.0f` | How badly stuck the door is (in percentages). If the percentage reaches 100, the door needs to be cut open to make it usable again. |
| `Door` | ToggleCoolDown (`togglecooldown`) | `float` | `1.0f` | The door cannot be opened/closed during this time after it has been opened/closed by another character. |
| `Door` | Window (`window`) | `Rectangle` | `"0.0,0.0,0.0,0.0"` | Position and size of the window on the door. The upper left corner is 0,0. Set the width and height to 0 if you don't want the door to have a window. |
| `ElectricalDischarger` | ChildArcVariance (`childarcvariance`) | `float` | `0.25f` | Controls how chaotic the child lightning arcs, traveling in air/water, are. A higher value creates jagged, spreading arcs with more random paths, whi… |
| `ElectricalDischarger` | ChildArcVarianceAcrossStructures (`childarcvarianceacrossstructures`) | `float` | `0.05f` | Controls how chaotic the child lightning arcs, traveling via structures, are. A higher value creates jagged, spreading arcs with more random paths, w… |
| `ElectricalDischarger` | DischargeDuration (`dischargeduration`) | `float` | `0.25f` | The duration of an individual discharge (in seconds). |
| `ElectricalDischarger` | ElectricityColor1 (`electricitycolor1`) | `Color` | `"173,216,230,255"` | The discharger effects are lerped randomly between two colors. This is the first color. |
| `ElectricalDischarger` | ElectricityColor2 (`electricitycolor2`) | `Color` | `"255,255,255,255"` | The discharger effects are lerped randomly between two colors. This is the second color. |
| `ElectricalDischarger` | MainArcVariance (`mainarcvariance`) | `float` | `0.5f` | Controls how chaotic the main lightning arc is. A higher value creates jagged, spreading arcs with more random paths, while a lower value results in … |
| `ElectricalDischarger` | OutdoorsOnly (`outdoorsonly`) | `bool` | `false` | If set to true, the discharge cannot travel inside the submarine nor shock anyone inside. |

_Use the `search_xml_schema` MCP tool to query all 764 properties in `ItemComponent`._

## `Mission` (showing 6 of 6)

| Owner Type | Property / XML Name | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `TriggerEvent` | CampaignOnly (`campaignonly`) | `bool` | `false` | — |
| `TriggerEvent` | Delay (`delay`) | `float` | `0.0f` | — |
| `TriggerEvent` | EventIdentifier (`eventidentifier`) | `Identifier` | `""` | — |
| `TriggerEvent` | EventTag (`eventtag`) | `Identifier` | `""` | — |
| `TriggerEvent` | Probability (`probability`) | `float` | `1.0f` | — |
| `TriggerEvent` | State (`state`) | `int` | `0` | — |

## `Other` (showing 60 of 1,154)

| Owner Type | Property / XML Name | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `AIParams` | AggressionCumulation (`aggressioncumulation`) | `float` | `0f` | How quickly the aggression level increases from StartAggression to MaxAggression when using the circle attack pattern. Artificial amount, applied onc… |
| `AIParams` | AggressionGreed (`aggressiongreed`) | `float` | `10f` | How much the targeting priority increases each time the character does damage to the target. The actual priority adjustment is calculated based on th… |
| `AIParams` | AggressionHurt (`aggressionhurt`) | `float` | `100f` | How much the targeting priority increases each time the character takes damage. Works like the greed value, described above. The default value is 100. |
| `AIParams` | AggressiveBoarding (`aggressiveboarding`) | `bool` | `false` | Does the character try to break inside the sub? |
| `AIParams` | AttackWhenProvoked (`attackwhenprovoked`) | `bool` | `false` | Does the character attack when provoked? When enabled, overrides the predefined targeting state with Attack and increases the priority of it. |
| `AIParams` | AvoidAbyss (`avoidabyss`) | `bool` | `true` | Is the creature allowed to navigate from and into the depths of the abyss? When enabled, the creatures will try to avoid the depths. |
| `AIParams` | AvoidGunfire (`avoidgunfire`) | `bool` | `false` | The character will flee for a brief moment when being shot at if not performing an attack. |
| `AIParams` | AvoidTime (`avoidtime`) | `float` | `3f` | How long the creature avoids gunfire. Also used when the creature is unlatched. |
| `AIParams` | CanOpenDoors (`canopendoors`) | `bool` | `false` | Does the creature know how to open doors (still requires a proper ID card). Humans can always open doors (They don't use this AI definition). |
| `AIParams` | CombatStrength (`combatstrength`) | `float` | `1.0f` | How strong other characters think this character is? Only affects AI. |
| `AIParams` | DamageThreshold (`damagethreshold`) | `float` | `0f` | How much damage is required for single attack to trigger avoiding/releasing targets. |
| `AIParams` | EnforceAggressiveBehaviorForMissions (`enforceaggressivebehaviorformissions`) | `bool` | `true` | Enforce aggressive behavior if the creature is spawned as a target of a monster mission. In outpost levels, makes the monster always able to perceive… |
| `AIParams` | FleeHealthThreshold (`fleehealththreshold`) | `float` | `0f` | If the health drops below this threshold, the character flees. In percentages. |
| `AIParams` | Hearing (`hearing`) | `float` | `1.0f` | Affects how far the character can hear the targets. Used as a multiplier. |
| `AIParams` | IdleStandStillDuration (`idlestandstillduration`) | `Vector2` | `"0,0"` | How long does the character stand still while idling (min, max)? |
| `AIParams` | IdleStandStillInterval (`idlestandstillinterval`) | `Vector2` | `"0,0"` | How often does the character stop to stand still while idling(min, max)? |
| `AIParams` | KeepDoorsClosed (`keepdoorsclosed`) | `bool` | `false` | Does the creature close the doors behind it. Humans don't use this AI definition. |
| `AIParams` | MaxAggression (`maxaggression`) | `float` | `100f` | Maximum aggression used in the circle attack pattern (0-100). The aggression affects how close and how fast to the target the monster circles. |
| `AIParams` | MaxPerceptionDistance (`maxperceptiondistance`) | `float` | `-1.0f` | Hard limit to how far the character can spot targets from, regardless of the sight/hearing or how visible or how much noise the target is making. Not… |
| `AIParams` | MinFleeTime (`minfleetime`) | `float` | `20f` | How long the creature flees before returning to normal state. When the creature sees the target or is being chased, it will always flee, if it's in t… |
| `AIParams` | PatrolDry (`patroldry`) | `bool` | `false` | Does the creature patrol the dry hulls while idling inside a friendly submarine? |
| `AIParams` | PatrolFlooded (`patrolflooded`) | `bool` | `false` | Does the creature patrol the flooded hulls while idling inside a friendly submarine? |
| `AIParams` | PlayDeadProbability (`playdeadprobability`) | `float` | `0f` | How likely it is that the creature plays dead (= ragdolls) while idling? Only allowed inside a sub (not in the open waters). Evaluated once, when the… |
| `AIParams` | RandomAttack (`randomattack`) | `bool` | `false` | If disabled (default), the character selects the limb based on a formula where the parameters are a) the priority of the attack b) the distance to th… |
| `AIParams` | Sight (`sight`) | `float` | `1.0f` | Affects how far the character can see the targets. Used as a multiplier. |
| `AIParams` | StartAggression (`startaggression`) | `float` | `0f` | Initial aggression used in the circle attack pattern (0-100). The aggression affects how close and how fast to the target the monster circles. |
| `AIParams` | StayInAbyss (`stayinabyss`) | `bool` | `false` | Does the creature try to keep in the abyss? Has effect only when AvoidAbyss is false. |
| `AIParams` | TargetOuterWalls (`targetouterwalls`) | `bool` | `true` | Should the character target or ignore walls when it's outside the submarine. |
| `AIParams` | UsePathFindingToGetInside (`usepathfindingtogetinside`) | `bool` | `false` | Unlike human AI, monsters normally only use pathfinding when they are inside the submarine. When this is enabled, the monsters can also use pathfindi… |
| `AIParams` | WallTargetingMethod (`walltargetingmethod`) | `WallTargetingMethod` | `WallTargetingMethod.Target` | Defines the method of checking whether there's a blocking (submarine) wall. |
| `AITrigger` | AllowToBeOverridden (`allowtobeoverridden`) | `bool` | `true` | Can this AITrigger be overridden by other AITriggers? |
| `AITrigger` | AllowToOverride (`allowtooverride`) | `bool` | `true` | Can this AITrigger override other active AITriggers? |
| `AITrigger` | Duration (`duration`) | `float` | `0f` | How long should the character stay in the specified state? If 0, the effect is permanent (unless overridden by another AITrigger). |
| `AITrigger` | MinDamage (`mindamage`) | `float` | `0f` | How much damage the character must receive for this AITrigger to become active? Checks the amount of damage the latest attack did to the character. |
| `AITrigger` | Probability (`probability`) | `float` | `1f` | How likely is the AI to change the state when this effect executes? 1 = always, 0.5 = 50% chance, 0 = never. |
| `AITrigger` | State (`state`) | `AIState` | `AIState.Idle` | The AI state the character should switch to. |
| `AnimationParams` | ArmIKStrength (`armikstrength`) | `float` | `1f` | How much force is used to rotate the arms to the IK position. |
| `AnimationParams` | CycleSpeed (`cyclespeed`) | `float` | `1.0f` | The speed of the "animation cycle", i.e. how fast the character takes steps or moves the tail/legs/arms (the outcome depends what the clip is about) |
| `AnimationParams` | FootTorque (`foottorque`) | `float` | `25.0f` | How much torque is used to rotate the feet to the correct orientation. |
| `AnimationParams` | HandIKStrength (`handikstrength`) | `float` | `1f` | How much force is used to rotate the hands to the IK position. |
| `AnimationParams` | HeadTorque (`headtorque`) | `float` | `50.0f` | How much torque is used to rotate the head to the correct orientation. |
| `AnimationParams` | TorsoTorque (`torsotorque`) | `float` | `50.0f` | How much torque is used to rotate the torso to the correct orientation. |
| `Attack` | AfterAttack (`afterattack`) | `AIBehaviorAfterAttack` | `AIBehaviorAfterAttack.FallBack` | The preferred AI behavior after the attack. |
| `Attack` | AfterAttackDelay (`afterattackdelay`) | `float` | `0f` | A delay before reacting after performing an attack. |
| `Attack` | AfterAttackSecondary (`afterattacksecondary`) | `AIBehaviorAfterAttack` | `AIBehaviorAfterAttack.FallBack` | Secondary AI behavior after the attack. The character first executes the AfterAttack behavior, then after AfterAttackSecondaryDelay passes, switches … |
| `Attack` | AfterAttackSecondaryDelay (`afterattacksecondarydelay`) | `float` | `0.0f` | How long the character executes the AfterAttack before switching to AfterAttackSecondary. The secondary behavior is ignored if this value is 0 or les… |
| `Attack` | AimRotationTorque (`aimrotationtorque`) | `float` | `0f` | How much the attack limb is rotated towards the target. Default 0 = no rotation. Only affects ranged attacks. |
| `Attack` | AimWithLimbs (`aimwithlimbs`) | `string` | `""` | The indices of the limbs that are rotated when aiming a ranged attack. By default same as the attack limb. Only affects ranged attacks. |
| `Attack` | ApplyForceOnLimbs (`applyforceonlimbs`) | `string` | `""` | List of limb indices to apply the force into. |
| `Attack` | ApplyForcesOnlyOnce (`applyforcesonlyonce`) | `bool` | `false` | Only apply the force once during the attacks lifetime. |
| `Attack` | AvoidFriendlyFire (`avoidfriendlyfire`) | `bool` | `false` | When enabled the attack will not be launched when there's a friendly character in the way. Only affects ranged attacks. |
| `Attack` | Blink (`blink`) | `bool` | `false` | Triggers the 'blink' animation on the attacking limbs when the attack executes. Used e.g. by abyss monsters to make their jaws close when attacking. |
| `Attack` | Context (`context`) | `AttackContext` | `AttackContext.Any` | The attack will be used only in this context. |
| `Attack` | CoolDown (`cooldown`) | `float` | `5f` | How long the AI must wait before it can use this attack again. |
| `Attack` | CoolDownRandomFactor (`cooldownrandomfactor`) | `float` | `0f` | A random factor applied to all cooldowns. Example: 0.1 -> adds a random value between -10% and 10% of the cooldown. Min 0 (default), Max 1 (could dis… |
| `Attack` | CreateWallDamageProjectiles (`createwalldamageprojectiles`) | `bool` | `false` | If the attack causes an explosion of wall damage shrapnel, should some of the shrapnel be launched as projectiles that can go through walls? |
| `Attack` | DamageRange (`damagerange`) | `float` | `0.0f` | The min distance from the attack limb to the target to do damage. In distance-based hit detection, the hit will be registered as soon as the target i… |
| `Attack` | Duration (`duration`) | `float` | `0.25f` | An approximation of the attack duration. Effectively defines the time window in which the hit can be registered. If set to too low value, it's possib… |
| `Attack` | EmitStructureDamageParticles (`emitstructuredamageparticles`) | `bool` | `true` | Whether or not damaging structures with the attack causes damage particles to emit. |
| `Attack` | Force (`force`) | `float` | `0.0f` | Applied to the attacking limb (or limbs defined using ApplyForceOnLimbs). The direction of the force is towards the target that's being attacked. |

_Use the `search_xml_schema` MCP tool to query all 1,154 properties in `Other`._

## `Prefab` (showing 60 of 215)

| Owner Type | Property / XML Name | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `BackgroundCreaturePrefab` | FadeOutDepth (`fadeoutdepth`) | `float` | `10000.0f` | Creatures fade out to the background color of the level the further they are from the camera. This value is the depth at which the object becomes "ma… |
| `HumanPrefab` | Hearing (`hearing`) | `float` | `1.0f` | Affects how far the character can hear sounds created by AI targets with the tag ProvocativeToHumanAI. Used as a multiplier on the sound range of the… |
| `HumanPrefab` | ModuleFlags (`moduleflags`) | `string` | `""` | What outpost module tags does the NPC prefer to spawn in. |
| `HumanPrefab` | RequireSpawnPointTag (`requirespawnpointtag`) | `bool` | `false` | If enabled, the NPC will not spawn if the specified spawn point tags can't be found. |
| `HumanPrefab` | SpawnPointTags (`spawnpointtags`) | `string` | `""` | Tag(s) of the spawnpoints the NPC prefers to spawn at. |
| `HumanPrefab` | StoreIdentifier (`storeidentifier`) | `string` | `""` | Store identifier(s) for this merchant NPC. Supports multiple identifiers separated by a semicolon. Merchants with the same combination of identifiers… |
| `ItemPrefab` | AISlowTurretPriority (`aislowturretpriority`) | `float` | `1.0f` | How much the bots prioritize shooting this item with slow turrets, like railguns? Defaults to 1. Not used if AITurretPriority is 0. Distance to the t… |
| `ItemPrefab` | AITurretPriority (`aiturretpriority`) | `float` | `1.0f` | How much the bots prioritize shooting this item with turrets? Defaults to 1. Distance to the target affects the decision making. |
| `ItemPrefab` | AITurretTargetingMaxDistance (`aiturrettargetingmaxdistance`) | `float` | `float.PositiveInfinity` | The max distance at which the bots are allowed to target the items. Defaults to infinity. |
| `ItemPrefab` | AllowDeselectWhenIdling (`allowdeselectwhenidling`) | `bool` | `true` | Are AI characters allowed to deselect the item when they're idling (and wander off?). |
| `ItemPrefab` | AllowRotatingInEditor (`allowrotatingineditor`) | `bool` | `true` | Can the item be rotated in the submarine editor? |
| `ItemPrefab` | AllowStealingContainedItems (`allowstealingcontaineditems`) | `bool` | `false` | If enabled, taking items from this container is never considered stealing. |
| `ItemPrefab` | BotPriority (`botpriority`) | `float` | `1f` | How much the bots prioritize this item when they seek for items. For example, bots prioritize less exosuit than the other diving suits. Defaults to 1… |
| `ItemPrefab` | DisableCommandMenuWhenSelected (`disablecommandmenuwhenselected`) | `bool` | `false` | If enabled, the player is unable to open the middle click menu when this item is selected. |
| `ItemPrefab` | DontTransferBetweenSubs (`donttransferbetweensubs`) | `bool` | `false` | If enabled, the item is not transferred when the player transfers items between subs. |
| `ItemPrefab` | GrabWhenSelected (`grabwhenselected`) | `bool` | `false` | Should the character who's selected the item grab it (hold their hand on it, the same way as they do when repairing)? Defaults to true on items that … |
| `ItemPrefab` | HideConditionBar (`hideconditionbar`) | `bool` | `false` | Hides the condition bar displayed at the bottom of the inventory slot the item is in. |
| `ItemPrefab` | HideConditionInTooltip (`hideconditionintooltip`) | `bool` | `false` | Hides the condition displayed in the item's tooltip. |
| `ItemPrefab` | IsAITurretTarget (`isaiturrettarget`) | `bool` | `false` | Should the bots shoot at this item with turret or not? Disabled by default. |
| `ItemPrefab` | IsDangerous (`isdangerous`) | `bool` | `false` | Bots avoid rooms with dangerous items in them. |
| `ItemPrefab` | MaxStackSizeCharacterInventory (`maxstacksizecharacterinventory`) | `int` | `-1` | Maximum stack size when the item is in a character inventory. |
| `ItemPrefab` | MaxStackSizeHoldableOrWearableInventory (`maxstacksizeholdableorwearableinventory`) | `int` | `-1` | Maximum stack size when the item is inside a holdable or wearable item. If not set, defaults to MaxStackSizeCharacterInventory. |
| `ItemPrefab` | ReceiveSubmarineImpacts (`receivesubmarineimpacts`) | `bool` | `false` | If true, submarine impacts will trigger OnImpact effects. Only applies to items with a null or non-dynamic physics body - items with dynamic bodies a… |
| `ItemPrefab` | SignalComponentColor (`signalcomponentcolor`) | `Color` | `"255,255,255,255"` | Used in circuit box to set the color of the nodes. |
| `ItemPrefab` | UnlockedRecipeInToolTip (`unlockedrecipeintooltip`) | `Identifier[]` | `""` | If set, the item's tooltip displays if the given fabrication recipe has been unlocked or not. The actual unlocking of the recipe should be handled in… |
| `JobPrefab` | AllowAlways (`allowalways`) | `bool` | `false` | If set to true, a client that has chosen this as their preferred job will get it regardless of the maximum number or the amount of spawnpoints in the… |
| `JobPrefab` | CampaignSetupUIOrder (`campaignsetupuiorder`) | `int` | `10` | Determines the order of the characters in the campaign setup ui. |
| `JobPrefab` | HiddenJob (`hiddenjob`) | `bool` | `false` | Hidden jobs are not selectable by players, but can be used by e.g. outpost NPCs. |
| `JobPrefab` | IdleBehavior (`idlebehavior`) | `AIObjectiveIdle.BehaviorType` | `AIObjectiveIdle.BehaviorType.Passive` | How should the character behave when idling (not doing any particular task)? |
| `JobPrefab` | InitialCount (`initialcount`) | `int` | `0` | The number of these characters in the crew the player starts with in the single player campaign. |
| `JobPrefab` | MaxNumber (`maxnumber`) | `int` | `100` | How many crew members can have the job (e.g. only one captain etc). |
| `JobPrefab` | MinKarma (`minkarma`) | `float` | `0.0f` | Minimum amount of karma a player must have to get assigned this job. |
| `JobPrefab` | MinNumber (`minnumber`) | `int` | `0` | How many crew members are required to have the job. I.e. if one captain is required, one captain is chosen even if all the players have set captain t… |
| `JobPrefab` | OnlyJobSpecificDialog (`onlyjobspecificdialog`) | `bool` | `false` | Can the character speak any random lines, or just ones specifically meant for the job? |
| `JobPrefab` | PriceMultiplier (`pricemultiplier`) | `float` | `1.0f` | Multiplier on the base hiring cost when hiring the character from an outpost. |
| `JobPrefab` | VitalityModifier (`vitalitymodifier`) | `float` | `0.0f` | How much the vitality of the character is increased/reduced from the default value (e.g. 10 = 110 total vitality if the default vitality is 100.). |
| `LevelObjectPrefab` | AlignWithSurface (`alignwithsurface`) | `bool` | `false` | Should the object be rotated to align it with the wall surface it spawns on. |
| `LevelObjectPrefab` | Alignment (`alignment`) | `Alignment` | `(Alignment.Top \| Alignment.Bottom \| Alignment.Left \| Alignment.Right)` | Which sides of a wall the object can spawn on. |
| `LevelObjectPrefab` | AllowAtEnd (`allowatend`) | `bool` | `true` | Can the object be placed near the end of the level (20% of the level width being considered too close). |
| `LevelObjectPrefab` | AllowAtStart (`allowatstart`) | `bool` | `true` | Can the object be placed near the start of the level (20% of the level width being considered too close). |
| `LevelObjectPrefab` | Commonness (`commonness`) | `float` | `1.0f` | How likely it is for the object to spawn in a level. This is relative to the commonness of the other objects - for example, having an object with a c… |
| `LevelObjectPrefab` | DepthRange (`depthrange`) | `Vector2` | `"0.0,1.0"` | The sprite depth of the object (min, max). Values of 0 or less make the object render in front of walls, values larger than 0 make it render behind w… |
| `LevelObjectPrefab` | FadeOutDepth (`fadeoutdepth`) | `float` | `3000.0f` | Objects fade out to the background color of the level the further they are from the camera. This value is the depth at which the object becomes "maxi… |
| `LevelObjectPrefab` | Health (`health`) | `float` | `100.0f` | Amount of health the object has. Only relevant if TakeLevelWallDamage is true. |
| `LevelObjectPrefab` | HideWhenBroken (`hidewhenbroken`) | `bool` | `false` | Should the object disappear if the object is destroyed? Only relevant if TakeLevelWallDamage is true. |
| `LevelObjectPrefab` | MaxCount (`maxcount`) | `int` | `10000` | Maximum number of this specific object per level. |
| `LevelObjectPrefab` | MinSurfaceWidth (`minsurfacewidth`) | `float` | `0.0f` | Minimum length of a graph edge the object can spawn on. |
| `LevelObjectPrefab` | RandomOffset (`randomoffset`) | `Vector2` | `"0,0"` | Random offset from the surface the object spawns on. |
| `LevelObjectPrefab` | RandomRotation (`randomrotation`) | `Vector2` | `"0.0,0.0"` | How much the rotation of the object can vary (min and max values in degrees). |
| `LevelObjectPrefab` | ScaleOscillation (`scaleoscillation`) | `Vector2` | `"0.0,0.0"` | How much the scale of the object oscillates on each axis. A value of 0.5,0.5 would make the object's scale oscillate from 100% to 150%. |
| `LevelObjectPrefab` | ScaleOscillationFrequency (`scaleoscillationfrequency`) | `float` | `0.0f` | How fast the object's scale oscillates. |
| `LevelObjectPrefab` | SonarDisruption (`sonardisruption`) | `float` | `0.0f` | How much the object disrupts submarine's sonar. |
| `LevelObjectPrefab` | SwingAmount (`swingamount`) | `float` | `0.0f` | How much the object swings (in degrees). |
| `LevelObjectPrefab` | SwingFrequency (`swingfrequency`) | `float` | `0.0f` | How fast the object swings. |
| `LevelObjectPrefab` | TakeLevelWallDamage (`takelevelwalldamage`) | `bool` | `false` | Can the object take damage from weapons/attacks that damage level walls. |
| `ParticlePrefab` | AnimDuration (`animduration`) | `float` | `1.0f` | The duration of the particle's animation cycle (if it's animated). |
| `ParticlePrefab` | BlendState (`blendstate`) | `ParticleBlendState` | `ParticleBlendState.AlphaBlend` | The type of blending to use when rendering the particle. |
| `ParticlePrefab` | CanEnterSubs (`canentersubs`) | `bool` | `true` | Is the particle considered to be inside a submarine if it spawns at a position inside a hull (causing it to move with the sub)? |
| `ParticlePrefab` | CollisionRadius (`collisionradius`) | `float` | `0.0f` | Radius of the particle's collider. Only has an effect if UseCollision is set to true. |
| `ParticlePrefab` | DeleteOnCollision (`deleteoncollision`) | `bool` | `false` | Does the particle disappear when it collides with something. |

_Use the `search_xml_schema` MCP tool to query all 215 properties in `Prefab`._
