# LuaCs Lua Globals & C# Bindings

> Auto-generated from `data/index.db` by `npm run docs:update`. Do not edit manually.
> **Barotrauma:** `0ff1b799` (v1.15.40.0) · **LuaCs:** `0be8b9e8` (game v1.15.4.0, mod v1.0.0) · **BaroModDoc:** `393fa727` · **BaseBaroPlugin:** `19105acb` · **Vanilla Content XML:** not configured

Total indexed entries: **441** across **9** binding kinds.

## Summary by Binding Kind

| Kind | Count |
| --- | ---: |
| `alias` | 4 |
| `descriptor` | 9 |
| `enum` | 30 |
| `extension` | 6 |
| `function` | 32 |
| `global` | 12 |
| `restriction` | 25 |
| `static-type` | 313 |
| `table` | 10 |

## `alias` (4)

| Lua Name | Realm | C# Target Type | Restricted | Description | Source |
| --- | --- | --- | --- | --- | --- |
| `CreateVector2` | shared | `Microsoft.Xna.Framework.Vector2` | No | Compatibility constructor alias for Vector2.__new. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:11` |
| `CreateVector3` | shared | `Microsoft.Xna.Framework.Vector3` | No | Compatibility constructor alias for Vector3.__new. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:12` |
| `CreateVector4` | shared | `Microsoft.Xna.Framework.Vector4` | No | Compatibility constructor alias for Vector4.__new. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:13` |
| `Descriptors` | shared | `Barotrauma.LuaCs.ISafeLuaUserDataService` | No | Backward-compatibility alias for LuaUserData. | `ContentPackageBuilder/Lua/LuaSetup.lua:23` |

## `descriptor` (9)

| Lua Name | Realm | C# Target Type | Restricted | Description | Source |
| --- | --- | --- | --- | --- | --- |
| `GUITextBox.OnTextChangedDelegate` | client | `Barotrauma.GUITextBox` | No | Custom MoonSharp member descriptor added on Barotrauma.GUITextBox. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:319` |
| `Client.BanPlayer` | server | `Barotrauma.Networking.Client` | No | Custom MoonSharp member descriptor added on Barotrauma.Networking.Client. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:280` |
| `Client.UnbanPlayer` | server | `Barotrauma.Networking.Client` | No | Custom MoonSharp member descriptor added on Barotrauma.Networking.Client. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:279` |
| `NetLobbyScreen.subs` | server | `Barotrauma.NetLobbyScreen` | No | Custom MoonSharp member descriptor added on Barotrauma.NetLobbyScreen. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:236` |
| `Client.ClientList` | shared | `Barotrauma.Networking.Client` | No | Custom MoonSharp member descriptor added on Barotrauma.Networking.Client. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:274` |
| `Client.SteamID` | shared | `Barotrauma.Networking.Client` | No | Custom MoonSharp member descriptor added on Barotrauma.Networking.Client. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:275` |
| `CustomInterface.customInterfaceElementList` | shared | `Barotrauma.Items.Components.CustomInterface` | No | Non-public field made accessible to Lua on Barotrauma.Items.Components.CustomInterface. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:225` |
| `ItemPrefab.GetItemPrefab` | shared | `Barotrauma.ItemPrefab` | No | Custom MoonSharp member descriptor added on Barotrauma.ItemPrefab. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:271` |
| `StatusEffect.user` | shared | `Barotrauma.StatusEffect` | No | Non-public field made accessible to Lua on Barotrauma.StatusEffect. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:206` |

## `enum` (30)

| Lua Name | Realm | C# Target Type | Restricted | Description | Source |
| --- | --- | --- | --- | --- | --- |
| `GUI.CursorState` | client | `Barotrauma.CursorState` | No | Enum table mapped from Barotrauma.CursorState. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:77` |
| `GUI.SoundType` | client | `Barotrauma.GUISoundType` | No | Enum table mapped from Barotrauma.GUISoundType. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:76` |
| `AbilityEffectType` | shared | `Barotrauma.AbilityEffectType` | No | Enum table mapped from Barotrauma.AbilityEffectType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:31` |
| `AbilityFlags` | shared | `Barotrauma.AbilityFlags` | No | Enum table mapped from Barotrauma.AbilityFlags. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:33` |
| `ActionType` | shared | `Barotrauma.ActionType` | No | Enum table mapped from Barotrauma.ActionType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:30` |
| `CanEnterSubmarine` | shared | `Barotrauma.CanEnterSubmarine` | No | Enum table mapped from Barotrauma.CanEnterSubmarine. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:49` |
| `CauseOfDeathType` | shared | `Barotrauma.CauseOfDeathType` | No | Enum table mapped from Barotrauma.CauseOfDeathType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:40` |
| `CharacterTeamType` | shared | `Barotrauma.CharacterTeamType` | No | Enum table mapped from Barotrauma.CharacterTeamType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:41` |
| `CharacterType` | shared | `Barotrauma.CharacterType` | No | Enum table mapped from Barotrauma.CharacterType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:47` |
| `ChatMessageType` | shared | `Barotrauma.Networking.ChatMessageType` | No | Enum table mapped from Barotrauma.Networking.ChatMessageType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:24` |
| `ChatMode` | shared | `Barotrauma.ChatMode` | No | Enum table mapped from Barotrauma.ChatMode. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:46` |
| `ClientPacketHeader` | shared | `Barotrauma.Networking.ClientPacketHeader` | No | Enum table mapped from Barotrauma.Networking.ClientPacketHeader. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:35` |
| `ClientPermissions` | shared | `Barotrauma.Networking.ClientPermissions` | No | Enum table mapped from Barotrauma.Networking.ClientPermissions. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:42` |
| `CombatMode` | shared | `Barotrauma.AIObjectiveCombat+CombatMode` | No | Enum table mapped from Barotrauma.AIObjectiveCombat+CombatMode. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:39` |
| `DeliveryMethod` | shared | `Barotrauma.Networking.DeliveryMethod` | No | Enum table mapped from Barotrauma.Networking.DeliveryMethod. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:34` |
| `DisconnectReason` | shared | `Barotrauma.Networking.DisconnectReason` | No | Enum table mapped from Barotrauma.Networking.DisconnectReason. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:38` |
| `Hook.HookMethodType` | shared | `Barotrauma.LuaCs.Compatibility.ILuaCsHook+HookMethodType` | No | Enum with values Before and After for Hook.Patch / Hook.RemovePatch. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:349` |
| `InvSlotType` | shared | `Barotrauma.InvSlotType` | No | Enum table mapped from Barotrauma.InvSlotType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:28` |
| `LimbType` | shared | `Barotrauma.LimbType` | No | Enum table mapped from Barotrauma.LimbType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:29` |
| `NumberType` | shared | `Barotrauma.NumberType` | No | Enum table mapped from Barotrauma.NumberType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:45` |
| `OrderCategory` | shared | `Barotrauma.OrderCategory` | No | Enum table mapped from Barotrauma.OrderCategory. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:43` |
| `PositionType` | shared | `Barotrauma.Level+PositionType` | No | Enum table mapped from Barotrauma.Level+PositionType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:27` |
| `RandSync` | shared | `Barotrauma.Rand+RandSync` | No | Enum table mapped from Barotrauma.Rand+RandSync. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:37` |
| `ServerLogMessageType` | shared | `Barotrauma.Networking.ServerLog+MessageType` | No | Enum table mapped from Barotrauma.Networking.ServerLog+MessageType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:26` |
| `ServerLog_MessageType` | shared | `Barotrauma.Networking.ServerLog+MessageType` | No | Enum table mapped from Barotrauma.Networking.ServerLog+MessageType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:25` |
| `ServerPacketHeader` | shared | `Barotrauma.Networking.ServerPacketHeader` | No | Enum table mapped from Barotrauma.Networking.ServerPacketHeader. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:36` |
| `SpawnType` | shared | `Barotrauma.SpawnType` | No | Enum table mapped from Barotrauma.SpawnType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:23` |
| `StatTypes` | shared | `Barotrauma.StatTypes` | No | Enum table mapped from Barotrauma.StatTypes. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:32` |
| `VoteType` | shared | `Barotrauma.Networking.VoteType` | No | Enum table mapped from Barotrauma.Networking.VoteType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:48` |
| `WearableType` | shared | `Barotrauma.WearableType` | No | Enum table mapped from Barotrauma.WearableType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:44` |

## `extension` (6)

| Lua Name | Realm | C# Target Type | Restricted | Description | Source |
| --- | --- | --- | --- | --- | --- |
| `Barotrauma.MathUtils` | shared | `Barotrauma.MathUtils` | No | MoonSharp extension methods class registered for Lua. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:267` |
| `Barotrauma.XMLExtensions` | shared | `Barotrauma.XMLExtensions` | No | MoonSharp extension methods class registered for Lua. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:268` |
| `ClientExtensions` | shared | `Barotrauma.LuaCs.ClientExtensions` | No | LuaCs extension methods class registered for Lua. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:283` |
| `ItemExtensions` | shared | `Barotrauma.LuaCs.ItemExtensions` | No | LuaCs extension methods class registered for Lua. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:284` |
| `MapEntityExtensions` | shared | `Barotrauma.LuaCs.MapEntityExtensions` | No | LuaCs extension methods class registered for Lua. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:285` |
| `QualityExtensions` | shared | `Barotrauma.LuaCs.QualityExtensions` | No | LuaCs extension methods class registered for Lua. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:286` |

## `function` (32)

| Lua Name | Realm | C# Target Type | Restricted | Description | Source |
| --- | --- | --- | --- | --- | --- |
| `Player.Ban` | shared | — | No | Compatibility wrapper function Player.Ban. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:53` |
| `Player.CheckPermission` | shared | — | No | Compatibility wrapper function Player.CheckPermission. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:75` |
| `Player.GetAllCharacters` | shared | — | No | Compatibility wrapper function Player.GetAllCharacters. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:29` |
| `Player.GetAllClients` | shared | — | No | Compatibility wrapper function Player.GetAllClients. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:33` |
| `Player.Kick` | shared | — | No | Compatibility wrapper function Player.Kick. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:49` |
| `Player.SetCharacterTeam` | shared | — | No | Compatibility wrapper function Player.SetCharacterTeam. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:41` |
| `Player.SetClientCharacter` | shared | — | No | Compatibility wrapper function Player.SetClientCharacter. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:37` |
| `Player.SetClientTeam` | shared | — | No | Compatibility wrapper function Player.SetClientTeam. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:45` |
| `Player.SetRadioRange` | shared | — | No | Compatibility wrapper function Player.SetRadioRange. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:65` |
| `Player.SetSpectatorPos` | shared | — | No | Compatibility wrapper function Player.SetSpectatorPos. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:61` |
| `Player.UnbanPlayer` | shared | — | No | Compatibility wrapper function Player.UnbanPlayer. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:57` |
| `Random.Range` | shared | — | No | Compatibility wrapper function Random.Range. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:17` |
| `Random.RangeFloat` | shared | — | No | Compatibility wrapper function Random.RangeFloat. | `ContentPackageBuilder/Lua/CompatibilityLib.lua:21` |
| `Util.FindClientCharacter` | shared | — | No | Lua helper Util.FindClientCharacter(character). | `ContentPackageBuilder/Lua/DefaultLib/Utils/Util.lua:78` |
| `Util.GetItemGroup` | shared | — | No | Lua helper Util.GetItemGroup(groupName). | `ContentPackageBuilder/Lua/DefaultLib/Utils/Util.lua:58` |
| `Util.GetItemsById` | shared | — | No | Lua helper Util.GetItemsById(id). | `ContentPackageBuilder/Lua/DefaultLib/Utils/Util.lua:70` |
| `Util.RegisterItemGroup` | shared | — | No | Lua helper Util.RegisterItemGroup(groupName, func). | `ContentPackageBuilder/Lua/DefaultLib/Utils/Util.lua:36` |
| `dofile` | shared | — | No | Executes a Lua file if permitted by LuaCsFile.CanReadFromPath. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:428` |
| `dostring` | shared | — | No | Executes a Lua source string. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:434` |
| `load` | shared | — | No | Compiles a Lua source string into a function. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:435` |
| `loadfile` | shared | — | No | Loads a Lua file chunk if permitted by LuaCsFile.CanReadFromPath. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:429` |
| `math.clamp` | shared | — | No | Lua helper math.clamp(value, min, max). | `ContentPackageBuilder/Lua/DefaultLib/Utils/Math.lua:9` |
| `math.lerp` | shared | — | No | Lua helper math.lerp(a, b, t). | `ContentPackageBuilder/Lua/DefaultLib/Utils/Math.lua:1` |
| `math.remap` | shared | — | No | Lua helper math.remap(value, inMin, inMax, outMin, outMax). | `ContentPackageBuilder/Lua/DefaultLib/Utils/Math.lua:32` |
| `math.round` | shared | — | No | Lua helper math.round(value, decimals). | `ContentPackageBuilder/Lua/DefaultLib/Utils/Math.lua:17` |
| `math.sign` | shared | — | No | Lua helper math.sign(value). | `ContentPackageBuilder/Lua/DefaultLib/Utils/Math.lua:26` |
| `printerror` | shared | — | No | Logs an error message via ILoggerService. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:432` |
| `require` | shared | `Barotrauma.LuaCs.LuaRequire` | No | Loads and caches a Lua module from package module paths. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:430` |
| `setmodulepaths` | shared | — | No | Overrides LuaScriptLoader module search paths. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:426` |
| `string.endsWith` | shared | — | No | Lua helper string.endsWith(str, ending). | `ContentPackageBuilder/Lua/DefaultLib/Utils/String.lua:8` |
| `string.startsWith` | shared | — | No | Lua helper string.startsWith(str, start). | `ContentPackageBuilder/Lua/DefaultLib/Utils/String.lua:1` |
| `trygetpackage` | shared | `Barotrauma.ContentPackage` | No | Tries to look up a loaded ContentPackage by name. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:442` |

## `global` (12)

| Lua Name | Realm | C# Target Type | Restricted | Description | Source |
| --- | --- | --- | --- | --- | --- |
| `CLIENT` | shared | `System.Boolean` | No | True on Client build, false on Server. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:480` |
| `CSActive` | shared | `System.Boolean` | No | True when Lua sandbox is disabled / C# access is active. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:476` |
| `ConfigService` | shared | `Barotrauma.LuaCs.ILuaConfigService` | No | Mod configuration read/write service. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:440` |
| `ExecutionNumber` | shared | `System.Int32` | No | Legacy execution counter global (initialized to 0). | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:475` |
| `Game` | shared | `Barotrauma.LuaCs.LuaGame` | No | Main game state, commands, spawn, and round helper singleton. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:436` |
| `Hook` | shared | `Barotrauma.LuaCs.EventService` | No | Event subscription (`Hook.Add`/`Remove`/`Call`) and Harmony patcher (`Hook.Patch`/`RemovePatch`, `Hook.HookMethodType`). | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:437` |
| `Logger` | shared | `Barotrauma.LuaCs.ILoggerService` | No | Structured logger service. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:444` |
| `LuaUserData` | shared | `Barotrauma.LuaCs.ISafeLuaUserDataService` | No | Type registration and reflection bridge (SafeLuaUserDataService when sandboxed, LuaUserDataService when DisableLuaSandb… | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:450` |
| `Networking` | shared | `Barotrauma.LuaCs.INetworkingService` | No | Custom multiplayer networking (`Start`, `Receive`, `Send`) and HTTP helpers. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:441` |
| `SERVER` | shared | `System.Boolean` | No | True on DedicatedServer/Server build, false on Client. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:479` |
| `Steam` | shared | — | No | Global exposed in LuaScriptManagementService.SetupEnvironment(). | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:445` |
| `Timer` | shared | `Barotrauma.LuaCsTimer` | No | Delayed and next-frame callback scheduler (`Wait`, `NextFrame`, `Clear`, `GetTime`). | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:438` |

## `restriction` (25)

| Lua Name | Realm | C# Target Type | Restricted | Description | Source |
| --- | --- | --- | --- | --- | --- |
| `ToolBox.OpenFileWithShell` | client | `Barotrauma.ToolBox` | Yes | Member removed from Lua descriptor for security. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:291` |
| `Barotrauma.ContentPackage` | shared | `Barotrauma.ContentPackage` | Yes | Restricted members removed from Lua: TryRenameLocal, TryDeleteLocal, TryCreateLocalFromWorkshop. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:113` |
| `Barotrauma.ContentPackageManager` | shared | `Barotrauma.ContentPackageManager` | Yes | Restricted members removed from Lua: UpdateContentPackageList, ReloadContentPackage, LoadVanillaFileList, Init. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:113` |
| `Barotrauma.ContentPackageManager+EnabledPackages` | shared | `Barotrauma.ContentPackageManager+EnabledPackages` | Yes | Restricted members removed from Lua: SetCore, SetCoreEnumerable, ReloadCore, ReloadPackage, EnableRegular, SetRegular, … | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:113` |
| `Barotrauma.ContentPackageManager+PackageSource` | shared | `Barotrauma.ContentPackageManager+PackageSource` | Yes | Restricted members removed from Lua: SaveRegularMod, SaveAndEnableRegularMod, SwapPackage, Refresh. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:113` |
| `Barotrauma.CorePackage` | shared | `Barotrauma.CorePackage` | Yes | Restricted members removed from Lua: TryRenameLocal, TryDeleteLocal, TryCreateLocalFromWorkshop. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:113` |
| `Barotrauma.RegularPackage` | shared | `Barotrauma.RegularPackage` | Yes | Restricted members removed from Lua: TryRenameLocal, TryDeleteLocal, TryCreateLocalFromWorkshop. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:113` |
| `HookPatchDeny:Barotrauma.ContentPackageManager` | shared | `Barotrauma.ContentPackageManager*` | Yes | Always prohibited as a Hook.Patch target in LuaPatcherService (even when sandbox is disabled). | `SharedProject/SharedSource/LuaCs/_Services/_Lua/LuaPatcherService.cs:163` |
| `HookPatchDeny:Barotrauma.Cs` | shared | `Barotrauma.Cs*` | Yes | Always prohibited as a Hook.Patch target in LuaPatcherService (even when sandbox is disabled). | `SharedProject/SharedSource/LuaCs/_Services/_Lua/LuaPatcherService.cs:163` |
| `HookPatchDeny:Barotrauma.IO` | shared | `Barotrauma.IO*` | Yes | Always prohibited as a Hook.Patch target in LuaPatcherService (even when sandbox is disabled). | `SharedProject/SharedSource/LuaCs/_Services/_Lua/LuaPatcherService.cs:163` |
| `HookPatchDeny:Barotrauma.Lua` | shared | `Barotrauma.Lua*` | Yes | Always prohibited as a Hook.Patch target in LuaPatcherService (even when sandbox is disabled). | `SharedProject/SharedSource/LuaCs/_Services/_Lua/LuaPatcherService.cs:163` |
| `HookPatchDeny:Barotrauma.SaveUtil` | shared | `Barotrauma.SaveUtil*` | Yes | Always prohibited as a Hook.Patch target in LuaPatcherService (even when sandbox is disabled). | `SharedProject/SharedSource/LuaCs/_Services/_Lua/LuaPatcherService.cs:163` |
| `HookPatchDeny:Barotrauma.Steam.` | shared | `Barotrauma.Steam.*` | Yes | Always prohibited as a Hook.Patch target in LuaPatcherService (even when sandbox is disabled). | `SharedProject/SharedSource/LuaCs/_Services/_Lua/LuaPatcherService.cs:163` |
| `HookPatchDeny:Barotrauma.ToolBox` | shared | `Barotrauma.ToolBox*` | Yes | Always prohibited as a Hook.Patch target in LuaPatcherService (even when sandbox is disabled). | `SharedProject/SharedSource/LuaCs/_Services/_Lua/LuaPatcherService.cs:163` |
| `SandboxDeny:Barotrauma.` | shared | `Barotrauma.*` | Yes | Blocked by SafeLuaUserDataService when Lua sandbox is enabled. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs:129` |
| `SandboxDeny:Barotrauma.Cs` | shared | `Barotrauma.Cs*` | Yes | Blocked by SafeLuaUserDataService when Lua sandbox is enabled. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs:95` |
| `SandboxDeny:Barotrauma.IO` | shared | `Barotrauma.IO*` | Yes | Blocked by SafeLuaUserDataService when Lua sandbox is enabled. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs:117` |
| `SandboxDeny:Barotrauma.Lua` | shared | `Barotrauma.Lua*` | Yes | Blocked by SafeLuaUserDataService when Lua sandbox is enabled. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs:94` |
| `SandboxDeny:Barotrauma.LuaCs` | shared | `Barotrauma.LuaCs*` | Yes | Blocked by SafeLuaUserDataService when Lua sandbox is enabled. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs:96` |
| `SandboxDeny:Barotrauma.SaveUtil` | shared | `Barotrauma.SaveUtil*` | Yes | Blocked by SafeLuaUserDataService when Lua sandbox is enabled. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs:123` |
| `SandboxDeny:Barotrauma.Steam.` | shared | `Barotrauma.Steam.*` | Yes | Blocked by SafeLuaUserDataService when Lua sandbox is enabled. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs:126` |
| `SandboxDeny:Barotrauma.ToolBox` | shared | `Barotrauma.ToolBox*` | Yes | Blocked by SafeLuaUserDataService when Lua sandbox is enabled. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs:120` |
| `SandboxDeny:HomeAndHarbor.` | shared | `HomeAndHarbor.*` | Yes | Blocked by SafeLuaUserDataService when Lua sandbox is enabled. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/SafeLuaUserDataService.cs:114` |
| `System.Xml.Linq.XDocument` | shared | `System.Xml.Linq.XDocument` | Yes | Restricted members removed from Lua: Load, Save. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:113` |
| `System.Xml.Linq.XElement` | shared | `System.Xml.Linq.XElement` | Yes | Restricted members removed from Lua: Load, Save. | `SharedProject/SharedSource/LuaCs/_Services/_Lua/DefaultLuaRegistrar.cs:113` |

## `static-type` (313)

| Lua Name | Realm | C# Target Type | Restricted | Description | Source |
| --- | --- | --- | --- | --- | --- |
| `AddedPunctuationLString` | client | `Barotrauma.AddedPunctuationLString` | No | LocalizedString binding for Barotrauma.AddedPunctuationLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `BackgroundMusic` | client | `Barotrauma.BackgroundMusic` | No | Static UserData binding for Barotrauma.BackgroundMusic. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:29` |
| `CapitalizeLString` | client | `Barotrauma.CapitalizeLString` | No | LocalizedString binding for Barotrauma.CapitalizeLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `ConcatLString` | client | `Barotrauma.ConcatLString` | No | LocalizedString binding for Barotrauma.ConcatLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `DamageSound` | client | `Barotrauma.DamageSound` | No | Static UserData binding for Barotrauma.DamageSound. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:31` |
| `FallbackLString` | client | `Barotrauma.FallbackLString` | No | LocalizedString binding for Barotrauma.FallbackLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `FormattedLString` | client | `Barotrauma.FormattedLString` | No | LocalizedString binding for Barotrauma.FormattedLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `GUI.Alignment` | client | `Barotrauma.Alignment` | No | Static UserData binding for Barotrauma.Alignment. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:74` |
| `GUI.Anchor` | client | `Barotrauma.Anchor` | No | Static UserData binding for Barotrauma.Anchor. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:73` |
| `GUI.Button` | client | `Barotrauma.GUIButton` | No | Static UserData binding for Barotrauma.GUIButton. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:46` |
| `GUI.Canvas` | client | `Barotrauma.GUICanvas` | No | Static UserData binding for Barotrauma.GUICanvas. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:48` |
| `GUI.ColorPicker` | client | `Barotrauma.GUIColorPicker` | No | Static UserData binding for Barotrauma.GUIColorPicker. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:58` |
| `GUI.Component` | client | `Barotrauma.GUIComponent` | No | Static UserData binding for Barotrauma.GUIComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:43` |
| `GUI.ContextMenu` | client | `Barotrauma.GUIContextMenu` | No | Static UserData binding for Barotrauma.GUIContextMenu. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:68` |
| `GUI.ContextMenuOption` | client | `Barotrauma.ContextMenuOption` | No | Static UserData binding for Barotrauma.ContextMenuOption. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:69` |
| `GUI.CreditsPlayer` | client | `Barotrauma.CreditsPlayer` | No | Static UserData binding for Barotrauma.CreditsPlayer. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:66` |
| `GUI.CustomComponent` | client | `Barotrauma.GUICustomComponent` | No | Static UserData binding for Barotrauma.GUICustomComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:60` |
| `GUI.DragHandle` | client | `Barotrauma.GUIDragHandle` | No | Static UserData binding for Barotrauma.GUIDragHandle. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:67` |
| `GUI.DropDown` | client | `Barotrauma.GUIDropDown` | No | Static UserData binding for Barotrauma.GUIDropDown. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:55` |
| `GUI.Frame` | client | `Barotrauma.GUIFrame` | No | Static UserData binding for Barotrauma.GUIFrame. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:49` |
| `GUI.GUI` | client | `Barotrauma.GUI` | No | Static UserData binding for Barotrauma.GUI. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:41` |
| `GUI.GUIStyle` | client | `Barotrauma.GUIStyle` | No | Static UserData binding for Barotrauma.GUIStyle. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:79` |
| `GUI.Graph` | client | `Barotrauma.Graph` | No | Static UserData binding for Barotrauma.Graph. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:63` |
| `GUI.Image` | client | `Barotrauma.GUIImage` | No | Static UserData binding for Barotrauma.GUIImage. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:52` |
| `GUI.LayoutGroup` | client | `Barotrauma.GUILayoutGroup` | No | Static UserData binding for Barotrauma.GUILayoutGroup. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:45` |
| `GUI.ListBox` | client | `Barotrauma.GUIListBox` | No | Static UserData binding for Barotrauma.GUIListBox. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:53` |
| `GUI.MessageBox` | client | `Barotrauma.GUIMessageBox` | No | Static UserData binding for Barotrauma.GUIMessageBox. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:57` |
| `GUI.NumberInput` | client | `Barotrauma.GUINumberInput` | No | Static UserData binding for Barotrauma.GUINumberInput. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:56` |
| `GUI.Pivot` | client | `Barotrauma.Pivot` | No | Static UserData binding for Barotrauma.Pivot. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:75` |
| `GUI.ProgressBar` | client | `Barotrauma.GUIProgressBar` | No | Static UserData binding for Barotrauma.GUIProgressBar. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:59` |
| `GUI.RectTransform` | client | `Barotrauma.RectTransform` | No | Static UserData binding for Barotrauma.RectTransform. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:44` |
| `GUI.ScissorComponent` | client | `Barotrauma.GUIScissorComponent` | No | Static UserData binding for Barotrauma.GUIScissorComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:61` |
| `GUI.Screen` | client | `Barotrauma.Screen` | No | Static UserData binding for Barotrauma.Screen. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:71` |
| `GUI.ScrollBar` | client | `Barotrauma.GUIScrollBar` | No | Static UserData binding for Barotrauma.GUIScrollBar. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:54` |
| `GUI.SerializableEntityEditor` | client | `Barotrauma.SerializableEntityEditor` | No | Static UserData binding for Barotrauma.SerializableEntityEditor. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:64` |
| `GUI.SlideshowPlayer` | client | `Barotrauma.SlideshowPlayer` | No | Static UserData binding for Barotrauma.SlideshowPlayer. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:65` |
| `GUI.Style` | client | `Barotrauma.GUIStyle` | No | Static UserData binding for Barotrauma.GUIStyle. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:42` |
| `GUI.TextBlock` | client | `Barotrauma.GUITextBlock` | No | Static UserData binding for Barotrauma.GUITextBlock. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:50` |
| `GUI.TextBox` | client | `Barotrauma.GUITextBox` | No | Static UserData binding for Barotrauma.GUITextBox. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:47` |
| `GUI.TickBox` | client | `Barotrauma.GUITickBox` | No | Static UserData binding for Barotrauma.GUITickBox. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:51` |
| `GUI.VideoPlayer` | client | `Barotrauma.VideoPlayer` | No | Static UserData binding for Barotrauma.VideoPlayer. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:62` |
| `GUISound` | client | `Barotrauma.GUISound` | No | Static UserData binding for Barotrauma.GUISound. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:30` |
| `InputTypeLString` | client | `Barotrauma.InputTypeLString` | No | LocalizedString binding for Barotrauma.InputTypeLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `JoinLString` | client | `Barotrauma.JoinLString` | No | LocalizedString binding for Barotrauma.JoinLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `Keys` | client | `Microsoft.Xna.Framework.Input.Keys` | No | Static UserData binding for Microsoft.Xna.Framework.Input.Keys. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:38` |
| `LimitLString` | client | `Barotrauma.LimitLString` | No | LocalizedString binding for Barotrauma.LimitLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `LocalizedString` | client | `Barotrauma.LocalizedString` | No | LocalizedString binding for Barotrauma.LocalizedString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `LowerLString` | client | `Barotrauma.LowerLString` | No | LocalizedString binding for Barotrauma.LowerLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `PlayerInput` | client | `Barotrauma.PlayerInput` | No | Static UserData binding for Barotrauma.PlayerInput. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:36` |
| `RawLString` | client | `Barotrauma.RawLString` | No | LocalizedString binding for Barotrauma.RawLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `ReplaceLString` | client | `Barotrauma.ReplaceLString` | No | LocalizedString binding for Barotrauma.ReplaceLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `ServerMsgLString` | client | `Barotrauma.ServerMsgLString` | No | LocalizedString binding for Barotrauma.ServerMsgLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `SettingControl` | client | `Barotrauma.LuaCs.ISettingControl` | No | Client settings UI control factory. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:419` |
| `SoundPlayer` | client | `Barotrauma.SoundPlayer` | No | Static UserData binding for Barotrauma.SoundPlayer. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:27` |
| `SoundPrefab` | client | `Barotrauma.SoundPrefab` | No | Static UserData binding for Barotrauma.SoundPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:28` |
| `Sounds.BandpassFilter` | client | `Barotrauma.Sounds.BandpassFilter` | No | Audio filter binding for Barotrauma.Sounds.BandpassFilter. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:18` |
| `Sounds.HighShelfFilter` | client | `Barotrauma.Sounds.HighShelfFilter` | No | Audio filter binding for Barotrauma.Sounds.HighShelfFilter. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:21` |
| `Sounds.HighpassFilter` | client | `Barotrauma.Sounds.HighpassFilter` | No | Audio filter binding for Barotrauma.Sounds.HighpassFilter. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:17` |
| `Sounds.LowShelfFilter` | client | `Barotrauma.Sounds.LowShelfFilter` | No | Audio filter binding for Barotrauma.Sounds.LowShelfFilter. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:20` |
| `Sounds.LowpassFilter` | client | `Barotrauma.Sounds.LowpassFilter` | No | Audio filter binding for Barotrauma.Sounds.LowpassFilter. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:16` |
| `Sounds.NotchFilter` | client | `Barotrauma.Sounds.NotchFilter` | No | Audio filter binding for Barotrauma.Sounds.NotchFilter. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:19` |
| `Sounds.PeakFilter` | client | `Barotrauma.Sounds.PeakFilter` | No | Audio filter binding for Barotrauma.Sounds.PeakFilter. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:22` |
| `SplitLString` | client | `Barotrauma.SplitLString` | No | LocalizedString binding for Barotrauma.SplitLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `Sprite` | client | `Barotrauma.Sprite` | No | Static UserData binding for Barotrauma.Sprite. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:35` |
| `SpriteEffects` | client | `Microsoft.Xna.Framework.Graphics.SpriteEffects` | No | Static UserData binding for Microsoft.Xna.Framework.Graphics.SpriteEffects. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:25` |
| `StripRichTagsLString` | client | `Barotrauma.StripRichTagsLString` | No | LocalizedString binding for Barotrauma.StripRichTagsLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `TagLString` | client | `Barotrauma.TagLString` | No | LocalizedString binding for Barotrauma.TagLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `TextureLoader` | client | `Barotrauma.TextureLoader` | No | Static UserData binding for Barotrauma.TextureLoader. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:34` |
| `TrimLString` | client | `Barotrauma.TrimLString` | No | LocalizedString binding for Barotrauma.TrimLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `UpperLString` | client | `Barotrauma.UpperLString` | No | LocalizedString binding for Barotrauma.UpperLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `WaterRenderer` | client | `Barotrauma.WaterRenderer` | No | Static UserData binding for Barotrauma.WaterRenderer. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:32` |
| `WrappedLString` | client | `Barotrauma.WrappedLString` | No | LocalizedString binding for Barotrauma.WrappedLString. | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:7` |
| `AddedPunctuationLString` | server | `Barotrauma.AddedPunctuationLString` | No | LocalizedString binding for Barotrauma.AddedPunctuationLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `CapitalizeLString` | server | `Barotrauma.CapitalizeLString` | No | LocalizedString binding for Barotrauma.CapitalizeLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `ConcatLString` | server | `Barotrauma.ConcatLString` | No | LocalizedString binding for Barotrauma.ConcatLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `FallbackLString` | server | `Barotrauma.FallbackLString` | No | LocalizedString binding for Barotrauma.FallbackLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `FormattedLString` | server | `Barotrauma.FormattedLString` | No | LocalizedString binding for Barotrauma.FormattedLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `InputTypeLString` | server | `Barotrauma.InputTypeLString` | No | LocalizedString binding for Barotrauma.InputTypeLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `JoinLString` | server | `Barotrauma.JoinLString` | No | LocalizedString binding for Barotrauma.JoinLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `LocalizedString` | server | `Barotrauma.LocalizedString` | No | LocalizedString binding for Barotrauma.LocalizedString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `LowerLString` | server | `Barotrauma.LowerLString` | No | LocalizedString binding for Barotrauma.LowerLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `RawLString` | server | `Barotrauma.RawLString` | No | LocalizedString binding for Barotrauma.RawLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `ReplaceLString` | server | `Barotrauma.ReplaceLString` | No | LocalizedString binding for Barotrauma.ReplaceLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `ServerMsgLString` | server | `Barotrauma.ServerMsgLString` | No | LocalizedString binding for Barotrauma.ServerMsgLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `SplitLString` | server | `Barotrauma.SplitLString` | No | LocalizedString binding for Barotrauma.SplitLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `StripRichTagsLString` | server | `Barotrauma.StripRichTagsLString` | No | LocalizedString binding for Barotrauma.StripRichTagsLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `TagLString` | server | `Barotrauma.TagLString` | No | LocalizedString binding for Barotrauma.TagLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `TrimLString` | server | `Barotrauma.TrimLString` | No | LocalizedString binding for Barotrauma.TrimLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `UpperLString` | server | `Barotrauma.UpperLString` | No | LocalizedString binding for Barotrauma.UpperLString. | `ContentPackageBuilder/Lua/DefaultLib/LibServer.lua:6` |
| `AIObjective` | shared | `Barotrauma.AIObjective` | No | Static UserData binding for Barotrauma.AIObjective. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:145` |
| `AIObjectiveChargeBatteries` | shared | `Barotrauma.AIObjectiveChargeBatteries` | No | Static UserData binding for Barotrauma.AIObjectiveChargeBatteries. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:146` |
| `AIObjectiveCleanupItem` | shared | `Barotrauma.AIObjectiveCleanupItem` | No | Static UserData binding for Barotrauma.AIObjectiveCleanupItem. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:147` |
| `AIObjectiveCleanupItems` | shared | `Barotrauma.AIObjectiveCleanupItems` | No | Static UserData binding for Barotrauma.AIObjectiveCleanupItems. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:148` |
| `AIObjectiveCombat` | shared | `Barotrauma.AIObjectiveCombat` | No | Static UserData binding for Barotrauma.AIObjectiveCombat. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:149` |
| `AIObjectiveContainItem` | shared | `Barotrauma.AIObjectiveContainItem` | No | Static UserData binding for Barotrauma.AIObjectiveContainItem. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:150` |
| `AIObjectiveDeconstructItem` | shared | `Barotrauma.AIObjectiveDeconstructItem` | No | Static UserData binding for Barotrauma.AIObjectiveDeconstructItem. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:151` |
| `AIObjectiveDeconstructItems` | shared | `Barotrauma.AIObjectiveDeconstructItems` | No | Static UserData binding for Barotrauma.AIObjectiveDeconstructItems. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:152` |
| `AIObjectiveEscapeHandcuffs` | shared | `Barotrauma.AIObjectiveEscapeHandcuffs` | No | Static UserData binding for Barotrauma.AIObjectiveEscapeHandcuffs. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:153` |
| `AIObjectiveExtinguishFire` | shared | `Barotrauma.AIObjectiveExtinguishFire` | No | Static UserData binding for Barotrauma.AIObjectiveExtinguishFire. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:154` |
| `AIObjectiveExtinguishFires` | shared | `Barotrauma.AIObjectiveExtinguishFires` | No | Static UserData binding for Barotrauma.AIObjectiveExtinguishFires. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:155` |
| `AIObjectiveFightIntruders` | shared | `Barotrauma.AIObjectiveFightIntruders` | No | Static UserData binding for Barotrauma.AIObjectiveFightIntruders. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:156` |
| `AIObjectiveFindDivingGear` | shared | `Barotrauma.AIObjectiveFindDivingGear` | No | Static UserData binding for Barotrauma.AIObjectiveFindDivingGear. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:157` |
| `AIObjectiveFindSafety` | shared | `Barotrauma.AIObjectiveFindSafety` | No | Static UserData binding for Barotrauma.AIObjectiveFindSafety. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:158` |
| `AIObjectiveFixLeak` | shared | `Barotrauma.AIObjectiveFixLeak` | No | Static UserData binding for Barotrauma.AIObjectiveFixLeak. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:159` |
| `AIObjectiveFixLeaks` | shared | `Barotrauma.AIObjectiveFixLeaks` | No | Static UserData binding for Barotrauma.AIObjectiveFixLeaks. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:160` |
| `AIObjectiveGetItem` | shared | `Barotrauma.AIObjectiveGetItem` | No | Static UserData binding for Barotrauma.AIObjectiveGetItem. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:161` |
| `AIObjectiveGoTo` | shared | `Barotrauma.AIObjectiveGoTo` | No | Static UserData binding for Barotrauma.AIObjectiveGoTo. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:162` |
| `AIObjectiveIdle` | shared | `Barotrauma.AIObjectiveIdle` | No | Static UserData binding for Barotrauma.AIObjectiveIdle. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:163` |
| `AIObjectiveOperateItem` | shared | `Barotrauma.AIObjectiveOperateItem` | No | Static UserData binding for Barotrauma.AIObjectiveOperateItem. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:164` |
| `AIObjectiveOperateItem` | shared | `Barotrauma.AIObjectiveOperateItem` | No | Static UserData binding for Barotrauma.AIObjectiveOperateItem. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:165` |
| `AIObjectivePumpWater` | shared | `Barotrauma.AIObjectivePumpWater` | No | Static UserData binding for Barotrauma.AIObjectivePumpWater. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:166` |
| `AIObjectiveRepairItem` | shared | `Barotrauma.AIObjectiveRepairItem` | No | Static UserData binding for Barotrauma.AIObjectiveRepairItem. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:167` |
| `AIObjectiveRepairItems` | shared | `Barotrauma.AIObjectiveRepairItems` | No | Static UserData binding for Barotrauma.AIObjectiveRepairItems. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:168` |
| `AIObjectiveRescue` | shared | `Barotrauma.AIObjectiveRescue` | No | Static UserData binding for Barotrauma.AIObjectiveRescue. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:169` |
| `AIObjectiveRescueAll` | shared | `Barotrauma.AIObjectiveRescueAll` | No | Static UserData binding for Barotrauma.AIObjectiveRescueAll. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:170` |
| `AIObjectiveReturn` | shared | `Barotrauma.AIObjectiveReturn` | No | Static UserData binding for Barotrauma.AIObjectiveReturn. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:171` |
| `AITarget` | shared | `Barotrauma.AITarget` | No | Static UserData binding for Barotrauma.AITarget. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:172` |
| `AccountId` | shared | `Barotrauma.Networking.AccountId` | No | Static UserData binding for Barotrauma.Networking.AccountId. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:137` |
| `Address` | shared | `Barotrauma.Networking.Address` | No | Static UserData binding for Barotrauma.Networking.Address. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:136` |
| `AfflictionPrefab` | shared | `Barotrauma.AfflictionPrefab` | No | Static UserData binding for Barotrauma.AfflictionPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:95` |
| `AttackResult` | shared | `Barotrauma.AttackResult` | No | Static UserData binding for Barotrauma.AttackResult. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:110` |
| `AutoItemPlacer` | shared | `Barotrauma.AutoItemPlacer` | No | Static UserData binding for Barotrauma.AutoItemPlacer. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:113` |
| `Byte` | shared | `Barotrauma.LuaByte` | No | Static UserData binding for Barotrauma.LuaByte. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:8` |
| `Character` | shared | `Barotrauma.Character` | No | Static UserData binding for Barotrauma.Character. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:72` |
| `CharacterHealth` | shared | `Barotrauma.CharacterHealth` | No | Static UserData binding for Barotrauma.CharacterHealth. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:73` |
| `CharacterInfo` | shared | `Barotrauma.CharacterInfo` | No | Static UserData binding for Barotrauma.CharacterInfo. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:75` |
| `CharacterInfoPrefab` | shared | `Barotrauma.CharacterInfoPrefab` | No | Static UserData binding for Barotrauma.CharacterInfoPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:78` |
| `CharacterInventory` | shared | `Barotrauma.CharacterInventory` | No | Static UserData binding for Barotrauma.CharacterInventory. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:61` |
| `CharacterPrefab` | shared | `Barotrauma.CharacterPrefab` | No | Static UserData binding for Barotrauma.CharacterPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:74` |
| `ChatMessage` | shared | `Barotrauma.Networking.ChatMessage` | No | Static UserData binding for Barotrauma.Networking.ChatMessage. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:97` |
| `Client` | shared | `Barotrauma.Networking.Client` | No | Static UserData binding for Barotrauma.Networking.Client. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:71` |
| `Color` | shared | `Microsoft.Xna.Framework.Color` | No | Static UserData binding for Microsoft.Xna.Framework.Color. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:190` |
| `Components.AdderComponent` | shared | `Barotrauma.Items.Components.AdderComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.AdderComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.AndComponent` | shared | `Barotrauma.Items.Components.AndComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.AndComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ArithmeticComponent` | shared | `Barotrauma.Items.Components.ArithmeticComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.ArithmeticComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ButtonTerminal` | shared | `Barotrauma.Items.Components.ButtonTerminal` | No | ItemComponent static binding for Barotrauma.Items.Components.ButtonTerminal. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ColorComponent` | shared | `Barotrauma.Items.Components.ColorComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.ColorComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ConcatComponent` | shared | `Barotrauma.Items.Components.ConcatComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.ConcatComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Connection` | shared | `Barotrauma.Items.Components.Connection` | No | ItemComponent static binding for Barotrauma.Items.Components.Connection. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ConnectionPanel` | shared | `Barotrauma.Items.Components.ConnectionPanel` | No | ItemComponent static binding for Barotrauma.Items.Components.ConnectionPanel. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Controller` | shared | `Barotrauma.Items.Components.Controller` | No | ItemComponent static binding for Barotrauma.Items.Components.Controller. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.CustomInterface` | shared | `Barotrauma.Items.Components.CustomInterface` | No | ItemComponent static binding for Barotrauma.Items.Components.CustomInterface. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Deconstructor` | shared | `Barotrauma.Items.Components.Deconstructor` | No | ItemComponent static binding for Barotrauma.Items.Components.Deconstructor. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.DelayComponent` | shared | `Barotrauma.Items.Components.DelayComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.DelayComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.DivideComponent` | shared | `Barotrauma.Items.Components.DivideComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.DivideComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.DockingPort` | shared | `Barotrauma.Items.Components.DockingPort` | No | ItemComponent static binding for Barotrauma.Items.Components.DockingPort. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Door` | shared | `Barotrauma.Items.Components.Door` | No | ItemComponent static binding for Barotrauma.Items.Components.Door. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ElectricalDischarger` | shared | `Barotrauma.Items.Components.ElectricalDischarger` | No | ItemComponent static binding for Barotrauma.Items.Components.ElectricalDischarger. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Engine` | shared | `Barotrauma.Items.Components.Engine` | No | ItemComponent static binding for Barotrauma.Items.Components.Engine. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.EntitySpawnerComponent` | shared | `Barotrauma.Items.Components.EntitySpawnerComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.EntitySpawnerComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.EqualsComponent` | shared | `Barotrauma.Items.Components.EqualsComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.EqualsComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ExponentiationComponent` | shared | `Barotrauma.Items.Components.ExponentiationComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.ExponentiationComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Fabricator` | shared | `Barotrauma.Items.Components.Fabricator` | No | ItemComponent static binding for Barotrauma.Items.Components.Fabricator. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.FunctionComponent` | shared | `Barotrauma.Items.Components.FunctionComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.FunctionComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.GeneticMaterial` | shared | `Barotrauma.Items.Components.GeneticMaterial` | No | ItemComponent static binding for Barotrauma.Items.Components.GeneticMaterial. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.GreaterComponent` | shared | `Barotrauma.Items.Components.GreaterComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.GreaterComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Growable` | shared | `Barotrauma.Items.Components.Growable` | No | ItemComponent static binding for Barotrauma.Items.Components.Growable. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.GrowthSideExtension` | shared | `Barotrauma.Items.Components.GrowthSideExtension` | No | ItemComponent static binding for Barotrauma.Items.Components.GrowthSideExtension. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Holdable` | shared | `Barotrauma.Items.Components.Holdable` | No | ItemComponent static binding for Barotrauma.Items.Components.Holdable. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.IdCard` | shared | `Barotrauma.Items.Components.IdCard` | No | ItemComponent static binding for Barotrauma.Items.Components.IdCard. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ItemComponent` | shared | `Barotrauma.Items.Components.ItemComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.ItemComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ItemContainer` | shared | `Barotrauma.Items.Components.ItemContainer` | No | ItemComponent static binding for Barotrauma.Items.Components.ItemContainer. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ItemLabel` | shared | `Barotrauma.Items.Components.ItemLabel` | No | ItemComponent static binding for Barotrauma.Items.Components.ItemLabel. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Ladder` | shared | `Barotrauma.Items.Components.Ladder` | No | ItemComponent static binding for Barotrauma.Items.Components.Ladder. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.LevelResource` | shared | `Barotrauma.Items.Components.LevelResource` | No | ItemComponent static binding for Barotrauma.Items.Components.LevelResource. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.LightComponent` | shared | `Barotrauma.Items.Components.LightComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.LightComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.LimbPos` | shared | `Barotrauma.Items.Components.LimbPos` | No | ItemComponent static binding for Barotrauma.Items.Components.LimbPos. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.MeleeWeapon` | shared | `Barotrauma.Items.Components.MeleeWeapon` | No | ItemComponent static binding for Barotrauma.Items.Components.MeleeWeapon. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.MemoryComponent` | shared | `Barotrauma.Items.Components.MemoryComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.MemoryComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.MiniMap` | shared | `Barotrauma.Items.Components.MiniMap` | No | ItemComponent static binding for Barotrauma.Items.Components.MiniMap. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ModuloComponent` | shared | `Barotrauma.Items.Components.ModuloComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.ModuloComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.MotionSensor` | shared | `Barotrauma.Items.Components.MotionSensor` | No | ItemComponent static binding for Barotrauma.Items.Components.MotionSensor. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.MultiplyComponent` | shared | `Barotrauma.Items.Components.MultiplyComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.MultiplyComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.NameTag` | shared | `Barotrauma.Items.Components.NameTag` | No | ItemComponent static binding for Barotrauma.Items.Components.NameTag. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.NotComponent` | shared | `Barotrauma.Items.Components.NotComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.NotComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.OrComponent` | shared | `Barotrauma.Items.Components.OrComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.OrComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.OscillatorComponent` | shared | `Barotrauma.Items.Components.OscillatorComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.OscillatorComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.OutpostTerminal` | shared | `Barotrauma.Items.Components.OutpostTerminal` | No | ItemComponent static binding for Barotrauma.Items.Components.OutpostTerminal. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.OxygenDetector` | shared | `Barotrauma.Items.Components.OxygenDetector` | No | ItemComponent static binding for Barotrauma.Items.Components.OxygenDetector. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.OxygenGenerator` | shared | `Barotrauma.Items.Components.OxygenGenerator` | No | ItemComponent static binding for Barotrauma.Items.Components.OxygenGenerator. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Pickable` | shared | `Barotrauma.Items.Components.Pickable` | No | ItemComponent static binding for Barotrauma.Items.Components.Pickable. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Planter` | shared | `Barotrauma.Items.Components.Planter` | No | ItemComponent static binding for Barotrauma.Items.Components.Planter. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.PowerContainer` | shared | `Barotrauma.Items.Components.PowerContainer` | No | ItemComponent static binding for Barotrauma.Items.Components.PowerContainer. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.PowerTransfer` | shared | `Barotrauma.Items.Components.PowerTransfer` | No | ItemComponent static binding for Barotrauma.Items.Components.PowerTransfer. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Powered` | shared | `Barotrauma.Items.Components.Powered` | No | ItemComponent static binding for Barotrauma.Items.Components.Powered. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.ProducedItem` | shared | `Barotrauma.Items.Components.ProducedItem` | No | ItemComponent static binding for Barotrauma.Items.Components.ProducedItem. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Projectile` | shared | `Barotrauma.Items.Components.Projectile` | No | ItemComponent static binding for Barotrauma.Items.Components.Projectile. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Propulsion` | shared | `Barotrauma.Items.Components.Propulsion` | No | ItemComponent static binding for Barotrauma.Items.Components.Propulsion. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Pump` | shared | `Barotrauma.Items.Components.Pump` | No | ItemComponent static binding for Barotrauma.Items.Components.Pump. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Quality` | shared | `Barotrauma.Items.Components.Quality` | No | ItemComponent static binding for Barotrauma.Items.Components.Quality. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.RangedWeapon` | shared | `Barotrauma.Items.Components.RangedWeapon` | No | ItemComponent static binding for Barotrauma.Items.Components.RangedWeapon. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Reactor` | shared | `Barotrauma.Items.Components.Reactor` | No | ItemComponent static binding for Barotrauma.Items.Components.Reactor. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.RegExFindComponent` | shared | `Barotrauma.Items.Components.RegExFindComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.RegExFindComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.RelayComponent` | shared | `Barotrauma.Items.Components.RelayComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.RelayComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.RemoteController` | shared | `Barotrauma.Items.Components.RemoteController` | No | ItemComponent static binding for Barotrauma.Items.Components.RemoteController. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.RepairTool` | shared | `Barotrauma.Items.Components.RepairTool` | No | ItemComponent static binding for Barotrauma.Items.Components.RepairTool. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Repairable` | shared | `Barotrauma.Items.Components.Repairable` | No | ItemComponent static binding for Barotrauma.Items.Components.Repairable. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Rope` | shared | `Barotrauma.Items.Components.Rope` | No | ItemComponent static binding for Barotrauma.Items.Components.Rope. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Scanner` | shared | `Barotrauma.Items.Components.Scanner` | No | ItemComponent static binding for Barotrauma.Items.Components.Scanner. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.SignalCheckComponent` | shared | `Barotrauma.Items.Components.SignalCheckComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.SignalCheckComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.SmokeDetector` | shared | `Barotrauma.Items.Components.SmokeDetector` | No | ItemComponent static binding for Barotrauma.Items.Components.SmokeDetector. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Sonar` | shared | `Barotrauma.Items.Components.Sonar` | No | ItemComponent static binding for Barotrauma.Items.Components.Sonar. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.SonarTransducer` | shared | `Barotrauma.Items.Components.SonarTransducer` | No | ItemComponent static binding for Barotrauma.Items.Components.SonarTransducer. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Sprayer` | shared | `Barotrauma.Items.Components.Sprayer` | No | ItemComponent static binding for Barotrauma.Items.Components.Sprayer. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.StatusHUD` | shared | `Barotrauma.Items.Components.StatusHUD` | No | ItemComponent static binding for Barotrauma.Items.Components.StatusHUD. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Steering` | shared | `Barotrauma.Items.Components.Steering` | No | ItemComponent static binding for Barotrauma.Items.Components.Steering. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.StringComponent` | shared | `Barotrauma.Items.Components.StringComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.StringComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.SubtractComponent` | shared | `Barotrauma.Items.Components.SubtractComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.SubtractComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Terminal` | shared | `Barotrauma.Items.Components.Terminal` | No | ItemComponent static binding for Barotrauma.Items.Components.Terminal. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Throwable` | shared | `Barotrauma.Items.Components.Throwable` | No | ItemComponent static binding for Barotrauma.Items.Components.Throwable. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.TriggerComponent` | shared | `Barotrauma.Items.Components.TriggerComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.TriggerComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.TrigonometricFunctionComponent` | shared | `Barotrauma.Items.Components.TrigonometricFunctionComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.TrigonometricFunctionComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Turret` | shared | `Barotrauma.Items.Components.Turret` | No | ItemComponent static binding for Barotrauma.Items.Components.Turret. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Vent` | shared | `Barotrauma.Items.Components.Vent` | No | ItemComponent static binding for Barotrauma.Items.Components.Vent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.VineTile` | shared | `Barotrauma.Items.Components.VineTile` | No | ItemComponent static binding for Barotrauma.Items.Components.VineTile. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.WaterDetector` | shared | `Barotrauma.Items.Components.WaterDetector` | No | ItemComponent static binding for Barotrauma.Items.Components.WaterDetector. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Wearable` | shared | `Barotrauma.Items.Components.Wearable` | No | ItemComponent static binding for Barotrauma.Items.Components.Wearable. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.WifiComponent` | shared | `Barotrauma.Items.Components.WifiComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.WifiComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.Wire` | shared | `Barotrauma.Items.Components.Wire` | No | ItemComponent static binding for Barotrauma.Items.Components.Wire. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Components.XorComponent` | shared | `Barotrauma.Items.Components.XorComponent` | No | ItemComponent static binding for Barotrauma.Items.Components.XorComponent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `ContentPackage` | shared | `Barotrauma.ContentPackage` | No | Static UserData binding for Barotrauma.ContentPackage. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:68` |
| `ContentPackageId` | shared | `Barotrauma.ContentPackageId` | No | Static UserData binding for Barotrauma.ContentPackageId. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:135` |
| `ContentPackageManager` | shared | `Barotrauma.ContentPackageManager` | No | Static UserData binding for Barotrauma.ContentPackageManager. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:63` |
| `ContentPath` | shared | `Barotrauma.ContentPath` | No | Static UserData binding for Barotrauma.ContentPath. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:123` |
| `ContentXElement` | shared | `Barotrauma.ContentXElement` | No | Static UserData binding for Barotrauma.ContentXElement. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:122` |
| `ConvertUnits` | shared | `FarseerPhysics.ConvertUnits` | No | Static UserData binding for FarseerPhysics.ConvertUnits. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:142` |
| `DamageModifier` | shared | `Barotrauma.DamageModifier` | No | Static UserData binding for Barotrauma.DamageModifier. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:117` |
| `DecalManager` | shared | `Barotrauma.DecalManager` | No | Static UserData binding for Barotrauma.DecalManager. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:112` |
| `Double` | shared | `Barotrauma.LuaDouble` | No | Static UserData binding for Barotrauma.LuaDouble. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:16` |
| `Endpoint` | shared | `Barotrauma.Networking.Endpoint` | No | Static UserData binding for Barotrauma.Networking.Endpoint. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:138` |
| `Entity` | shared | `Barotrauma.Entity` | No | Static UserData binding for Barotrauma.Entity. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:103` |
| `EventManagerSettings` | shared | `Barotrauma.EventManagerSettings` | No | Static UserData binding for Barotrauma.EventManagerSettings. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:56` |
| `EventPrefab` | shared | `Barotrauma.EventPrefab` | No | Static UserData binding for Barotrauma.EventPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:52` |
| `EventSet` | shared | `Barotrauma.EventSet` | No | Static UserData binding for Barotrauma.EventSet. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:55` |
| `Explosion` | shared | `Barotrauma.Explosion` | No | Static UserData binding for Barotrauma.Explosion. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:140` |
| `FactionPrefab` | shared | `Barotrauma.FactionPrefab` | No | Static UserData binding for Barotrauma.FactionPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:85` |
| `File` | shared | `Barotrauma.LuaCsFile` | No | Sandboxed file I/O helper (Save/LocalMods/WorkshopMods). | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:439` |
| `FireSource` | shared | `Barotrauma.FireSource` | No | Static UserData binding for Barotrauma.FireSource. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:106` |
| `Float` | shared | `Barotrauma.LuaSingle` | No | Static UserData binding for Barotrauma.LuaSingle. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:19` |
| `GameSettings` | shared | `Barotrauma.GameSettings` | No | Static UserData binding for Barotrauma.GameSettings. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:64` |
| `Gap` | shared | `Barotrauma.Gap` | No | Static UserData binding for Barotrauma.Gap. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:100` |
| `Hull` | shared | `Barotrauma.Hull` | No | Static UserData binding for Barotrauma.Hull. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:99` |
| `IPAddress` | shared | `System.Net.IPAddress` | No | Static UserData binding for System.Net.IPAddress. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:134` |
| `Identifier` | shared | `Barotrauma.Identifier` | No | Static UserData binding for Barotrauma.Identifier. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:66` |
| `InputType` | shared | `Barotrauma.InputType` | No | Static UserData binding for Barotrauma.InputType. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:50` |
| `Int16` | shared | `Barotrauma.LuaInt16` | No | Static UserData binding for Barotrauma.LuaInt16. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:9` |
| `Int32` | shared | `Barotrauma.LuaInt32` | No | Static UserData binding for Barotrauma.LuaInt32. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:11` |
| `Int64` | shared | `Barotrauma.LuaInt64` | No | Static UserData binding for Barotrauma.LuaInt64. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:13` |
| `Inventory` | shared | `Barotrauma.Inventory` | No | Static UserData binding for Barotrauma.Inventory. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:60` |
| `Item` | shared | `Barotrauma.Item` | No | Static UserData binding for Barotrauma.Item. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:79` |
| `ItemInventory` | shared | `Barotrauma.ItemInventory` | No | Static UserData binding for Barotrauma.ItemInventory. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:62` |
| `ItemPrefab` | shared | `Barotrauma.ItemPrefab` | No | Static UserData binding for Barotrauma.ItemPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:82` |
| `Job` | shared | `Barotrauma.Job` | No | Static UserData binding for Barotrauma.Job. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:92` |
| `JobPrefab` | shared | `Barotrauma.JobPrefab` | No | Static UserData binding for Barotrauma.JobPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:93` |
| `JobVariant` | shared | `Barotrauma.JobVariant` | No | Static UserData binding for Barotrauma.JobVariant. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:94` |
| `LanguageIdentifier` | shared | `Barotrauma.LanguageIdentifier` | No | Static UserData binding for Barotrauma.LanguageIdentifier. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:67` |
| `Level` | shared | `Barotrauma.Level` | No | Static UserData binding for Barotrauma.Level. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:88` |
| `LevelGenerationParams` | shared | `Barotrauma.LevelGenerationParams` | No | Static UserData binding for Barotrauma.LevelGenerationParams. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:89` |
| `MapEntity` | shared | `Barotrauma.MapEntity` | No | Static UserData binding for Barotrauma.MapEntity. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:104` |
| `MapEntityPrefab` | shared | `Barotrauma.MapEntityPrefab` | No | Static UserData binding for Barotrauma.MapEntityPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:81` |
| `Matrix` | shared | `Microsoft.Xna.Framework.Matrix` | No | Static UserData binding for Microsoft.Xna.Framework.Matrix. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:193` |
| `Md5Hash` | shared | `Barotrauma.Md5Hash` | No | Static UserData binding for Barotrauma.Md5Hash. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:121` |
| `Mission` | shared | `Barotrauma.Mission` | No | Static UserData binding for Barotrauma.Mission. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:87` |
| `MissionPrefab` | shared | `Barotrauma.MissionPrefab` | No | Static UserData binding for Barotrauma.MissionPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:86` |
| `NetConfig` | shared | `Barotrauma.Networking.NetConfig` | No | Static UserData binding for Barotrauma.Networking.NetConfig. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:58` |
| `NetEntityEvent` | shared | `Barotrauma.Networking.NetEntityEvent` | No | Static UserData binding for Barotrauma.Networking.NetEntityEvent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:108` |
| `NetworkConnection` | shared | `Barotrauma.Networking.NetworkConnection` | No | Static UserData binding for Barotrauma.Networking.NetworkConnection. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:59` |
| `Order` | shared | `Barotrauma.Order` | No | Static UserData binding for Barotrauma.Order. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:174` |
| `OrderPrefab` | shared | `Barotrauma.OrderPrefab` | No | Static UserData binding for Barotrauma.OrderPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:175` |
| `OrderTarget` | shared | `Barotrauma.OrderTarget` | No | Static UserData binding for Barotrauma.OrderTarget. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:176` |
| `OutpostGenerationParams` | shared | `Barotrauma.OutpostGenerationParams` | No | Static UserData binding for Barotrauma.OutpostGenerationParams. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:90` |
| `OutpostGenerator` | shared | `Barotrauma.OutpostGenerator` | No | Static UserData binding for Barotrauma.OutpostGenerator. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:116` |
| `Physics` | shared | `Barotrauma.Physics` | No | Static UserData binding for Barotrauma.Physics. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:105` |
| `Point` | shared | `Microsoft.Xna.Framework.Point` | No | Static UserData binding for Microsoft.Xna.Framework.Point. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:191` |
| `PropertyConditional` | shared | `Barotrauma.PropertyConditional` | No | Static UserData binding for Barotrauma.PropertyConditional. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:114` |
| `Rectangle` | shared | `Microsoft.Xna.Framework.Rectangle` | No | Static UserData binding for Microsoft.Xna.Framework.Rectangle. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:192` |
| `RichString` | shared | `Barotrauma.RichString` | No | Static UserData binding for Barotrauma.RichString. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:65` |
| `RuinGenerationParams` | shared | `Barotrauma.RuinGeneration.RuinGenerationParams` | No | Static UserData binding for Barotrauma.RuinGeneration.RuinGenerationParams. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:91` |
| `SByte` | shared | `Barotrauma.LuaSByte` | No | Static UserData binding for Barotrauma.LuaSByte. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:7` |
| `Screen` | shared | `Barotrauma.Screen` | No | Static UserData binding for Barotrauma.Screen. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:109` |
| `Short` | shared | `Barotrauma.LuaInt16` | No | Static UserData binding for Barotrauma.LuaInt16. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:20` |
| `Signal` | shared | `Barotrauma.Items.Components.Signal` | No | Static UserData binding for Barotrauma.Items.Components.Signal. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:101` |
| `Single` | shared | `Barotrauma.LuaSingle` | No | Static UserData binding for Barotrauma.LuaSingle. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:15` |
| `SkillSettings` | shared | `Barotrauma.SkillSettings` | No | Static UserData binding for Barotrauma.SkillSettings. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:96` |
| `SoundsFile` | shared | `Barotrauma.SoundsFile` | No | Static UserData binding for Barotrauma.SoundsFile. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:130` |
| `StatusEffect` | shared | `Barotrauma.StatusEffect` | No | Static UserData binding for Barotrauma.StatusEffect. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:115` |
| `Structure` | shared | `Barotrauma.Structure` | No | Static UserData binding for Barotrauma.Structure. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:98` |
| `Submarine` | shared | `Barotrauma.Submarine` | No | Static UserData binding for Barotrauma.Submarine. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:70` |
| `SubmarineInfo` | shared | `Barotrauma.SubmarineInfo` | No | Static UserData binding for Barotrauma.SubmarineInfo. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:102` |
| `TalentPrefab` | shared | `Barotrauma.TalentPrefab` | No | Static UserData binding for Barotrauma.TalentPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:84` |
| `TalentTree` | shared | `Barotrauma.TalentTree` | No | Static UserData binding for Barotrauma.TalentTree. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:83` |
| `TempClient` | shared | `Barotrauma.Networking.TempClient` | No | Static UserData binding for Barotrauma.Networking.TempClient. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:111` |
| `TextManager` | shared | `Barotrauma.TextManager` | No | Static UserData binding for Barotrauma.TextManager. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:107` |
| `TimeSpan` | shared | `System.TimeSpan` | No | Static UserData binding for System.TimeSpan. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:133` |
| `ToolBox` | shared | `Barotrauma.ToolBox` | No | Static UserData binding for Barotrauma.ToolBox. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:143` |
| `TraitorEvent` | shared | `Barotrauma.TraitorEvent` | No | Static UserData binding for Barotrauma.TraitorEvent. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:54` |
| `TraitorEventPrefab` | shared | `Barotrauma.TraitorEventPrefab` | No | Static UserData binding for Barotrauma.TraitorEventPrefab. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:53` |
| `TraitorManager` | shared | `Barotrauma.TraitorManager` | No | Static UserData binding for Barotrauma.TraitorManager. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:118` |
| `UInt16` | shared | `Barotrauma.LuaUInt16` | No | Static UserData binding for Barotrauma.LuaUInt16. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:10` |
| `UInt32` | shared | `Barotrauma.LuaUInt32` | No | Static UserData binding for Barotrauma.LuaUInt32. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:12` |
| `UInt64` | shared | `Barotrauma.LuaUInt64` | No | Static UserData binding for Barotrauma.LuaUInt64. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:14` |
| `UShort` | shared | `Barotrauma.LuaUInt16` | No | Static UserData binding for Barotrauma.LuaUInt16. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:21` |
| `Vector2` | shared | `Microsoft.Xna.Framework.Vector2` | No | Static UserData binding for Microsoft.Xna.Framework.Vector2. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:187` |
| `Vector3` | shared | `Microsoft.Xna.Framework.Vector3` | No | Static UserData binding for Microsoft.Xna.Framework.Vector3. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:188` |
| `Vector4` | shared | `Microsoft.Xna.Framework.Vector4` | No | Static UserData binding for Microsoft.Xna.Framework.Vector4. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:189` |
| `Voting` | shared | `Barotrauma.Voting` | No | Static UserData binding for Barotrauma.Voting. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:132` |
| `WayPoint` | shared | `Barotrauma.WayPoint` | No | Static UserData binding for Barotrauma.WayPoint. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:69` |
| `XAttribute` | shared | `System.Xml.Linq.XAttribute` | No | Static UserData binding for System.Xml.Linq.XAttribute. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:126` |
| `XContainer` | shared | `System.Xml.Linq.XContainer` | No | Static UserData binding for System.Xml.Linq.XContainer. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:127` |
| `XDocument` | shared | `System.Xml.Linq.XDocument` | No | Static UserData binding for System.Xml.Linq.XDocument. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:128` |
| `XElement` | shared | `System.Xml.Linq.XElement` | No | Static UserData binding for System.Xml.Linq.XElement. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:124` |
| `XName` | shared | `System.Xml.Linq.XName` | No | Static UserData binding for System.Xml.Linq.XName. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:125` |
| `XNode` | shared | `System.Xml.Linq.XNode` | No | Static UserData binding for System.Xml.Linq.XNode. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:129` |

## `table` (10)

| Lua Name | Realm | C# Target Type | Restricted | Description | Source |
| --- | --- | --- | --- | --- | --- |
| `GUI` | client | `Barotrauma.GUI` | No | Client GUI types and helpers (__index falls back to Barotrauma.GUI). | `ContentPackageBuilder/Lua/DefaultLib/LibClient.lua:40` |
| `Components` | shared | `Barotrauma.Items.Components.ItemComponent` | No | Lookup table of Barotrauma ItemComponent static UserData bindings. | `ContentPackageBuilder/Lua/DefaultLib/LibShared.lua:178` |
| `Events` | shared | `Barotrauma.LuaCs.Events.IEvent` | No | Table mapping every non-generic IEvent interface name to its static UserData. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:473` |
| `Player` | shared | — | No | Compatibility helper table (Player). | `ContentPackageBuilder/Lua/CompatibilityLib.lua:79` |
| `Random` | shared | — | No | Compatibility helper table (Random). | `ContentPackageBuilder/Lua/CompatibilityLib.lua:25` |
| `SettingBase` | shared | `Barotrauma.LuaCs.Data.ISettingBase'1` | No | Generic settings interface statics keyed by primitive CLR type name (e.g. SettingBase.Boolean). | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:364` |
| `SettingList` | shared | `Barotrauma.LuaCs.Data.ISettingList'1` | No | Generic settings interface statics keyed by primitive CLR type name (e.g. SettingList.Boolean). | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:364` |
| `SettingRangeBase` | shared | `Barotrauma.LuaCs.Data.ISettingRangeBase'1` | No | Generic settings interface statics keyed by primitive CLR type name (e.g. SettingRangeBase.Boolean). | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:364` |
| `SteamApi` | shared | `Barotrauma.LuaCsSteam` | No | Disabled stub in LuaCs (file begins with `if true then return end`). | `ContentPackageBuilder/Lua/DefaultLib/Utils/SteamApi.lua:1` |
| `Util` | shared | — | No | Built-in LuaCs utility table. | `ContentPackageBuilder/Lua/DefaultLib/Utils/Util.lua:1` |
