# Console Commands Reference

> Auto-generated from `data/index.db` by `npm run docs:update`. Do not edit manually.
> **Barotrauma:** `0ff1b799` (v1.15.40.0) · **LuaCs:** `0be8b9e8` (game v1.15.4.0, mod v1.0.0) · **BaroModDoc:** `393fa727` · **BaseBaroPlugin:** `19105acb` · **Vanilla Content XML:** not configured

Total indexed commands: **326**.

| Repo | Command | Realm | Help / Usage | Source |
| --- | --- | --- | --- | --- |
| barotrauma | `adjustprice` | client | adjustprice — Recursively prints out expected price adjustments for items derived from this item. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1911` |
| barotrauma | `alpha` | client | Change the alpha (as bytes from 0 to 255) of the selected item/structure instances. Applied only in the subeditor. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1291` |
| barotrauma | `analyzeitem` | client | analyzeitem — Analyzes one item for exploits. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1771` |
| barotrauma | `autohull` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:412` |
| barotrauma | `bindkey` | client | bindkey [key] [command] — Binds a key to a command. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:726` |
| barotrauma | `bumpitem` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3027` |
| barotrauma | `camerasettings` | client | camerasettings [defaultzoom] [zoomsmoothness] [movesmoothness] [minzoom] [maxzoom] — debug command for testing camera settings. The values default to 1.1, 8.0,… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2874` |
| barotrauma | `checkcrafting` | client | checkcrafting — Checks item deconstruction & crafting recipes for inconsistencies. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1664` |
| barotrauma | `checkcraftingexploits` | client | checkcraftingexploits — Finds outright item exploits created by buying store-bought ingredients and constructing them into sellable items. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1848` |
| barotrauma | `checkduplicateloca` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2375` |
| barotrauma | `checkduplicates` | client | Checks the given language for duplicate translation keys and writes to file. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3414` |
| barotrauma | `checkmissingloca` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2097` |
| barotrauma | `clearentities` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1330` |
| barotrauma | `clientlist` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:896` |
| barotrauma | `color\|colour` | client | Change color (as bytes from 0 to 255) of the selected item/structure instances. Applied only in the subeditor. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1090` |
| barotrauma | `comparelocafiles` | client | comparelocafiles [file1] [file2] | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2447` |
| barotrauma | `converttowreck` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2544` |
| barotrauma | `copycharacterinfotoclipboard` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2855` |
| barotrauma | `copyitemnames` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:402` |
| barotrauma | `csvtoxml` | client | csvtoxml -> Converts .csv localization files Content/Texts/Texts.csv and Content/Texts/NPCConversations.csv to .xml for use in-game. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3430` |
| barotrauma | `deathprompt` | client | Shows the death prompt for testing purposes. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2757` |
| barotrauma | `debugjobassignment` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:913` |
| barotrauma | `deconstructvalue` | client | deconstructvalue — Views and compares deconstructed component prices for this item. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1958` |
| barotrauma | `dumpentitytexts` | client | dumpentitytexts [filepath] — gets the names and descriptions of all entity prefabs and writes them into a file along with xml tags that can be used in translat… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3135` |
| barotrauma | `dumpeventtexts` | client | dumpeventtexts [sourcepath] [destinationpath] — gets the texts from event files and writes them into a file along with xml tags that can be used in translation… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3149` |
| barotrauma | `dumptexts` | client | dumptexts [filepath] — Extracts all the texts from the given text xml and writes them into a file (using the same filename, but with the .txt extension). If th… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3039` |
| barotrauma | `editcharacters\|charactereditor` | client | editcharacters/charactereditor — Switch to the Character Editor to edit/create the ragdolls and animations of characters. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:511` |
| barotrauma | `editevents\|eventeditor` | client | editevents/eventeditor — Switch to the Event Editor to edit scripted events. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:506` |
| barotrauma | `editlevels\|leveleditor` | client | editlevels/leveleditor — Switch to the Level Editor to edit levels. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:496` |
| barotrauma | `editparticles\|particleeditor` | client | editparticles/particleeditor — Switch to the Particle Editor to edit particle effects. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:491` |
| barotrauma | `editserversettings` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3591` |
| barotrauma | `editsprites\|spriteeditor` | client | editsprites/spriteeditor — Switch to the Sprite Editor to edit the source rects and origins of sprites. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:501` |
| barotrauma | `editsubs\|subeditor` | client | editsubs/subeditor [file path/ingame] — Switch to the Submarine Editor to create or edit submarines. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:471` |
| barotrauma | `enablecheats` | client | enablecheats — Enables cheat commands and disables achievements during this play session. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:435` |
| barotrauma | `eventstats` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2506` |
| barotrauma | `flip` | client | Flip the currently controlled character. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3015` |
| barotrauma | `flipx` | client | flipx — mirror the main submarine horizontally | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:4096` |
| barotrauma | `forcebeaconstation\|forcebeacon` | client | forcebeaconstation [station name] — When generating levels, ensures a specific beacon station is generated. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:641` |
| barotrauma | `forcetimeout` | client | Immediately cause the client to time out if one is running. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3023` |
| barotrauma | `forcewreck` | client | forcewreck [wreckname] (optional, ThalamusSpawn)[Random/Forced/Disabled] — When generating levels, ensures a specific wreck is generated. Second optional param… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:591` |
| barotrauma | `fpscounter` | client | fpscounter — Toggle the FPS counter. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1504` |
| barotrauma | `game` | client | gamescreen/game — Go to the "in-game" view. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:461` |
| barotrauma | `gchelper` | client | gchelper — Toggle garbage collection overlay. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2603` |
| barotrauma | `generatelevels` | client | generatelevels [amount] — generate a bunch of levels with the currently selected parameters in the level editor. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2911` |
| barotrauma | `getprefabinfo` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2846` |
| barotrauma | `getproperties` | client | Goes through the MapEntity prefabs and checks their serializable properties for localization issues. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3454` |
| barotrauma | `head` | client | Load the head sprite and the wearables (hair etc). Required argument: head id. Optional arguments: hair index, beard index, moustache index, face attachment in… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:4106` |
| barotrauma | `hudlayoutdebugdraw\|debugdrawhudlayout` | client | hudlayoutdebugdraw — Toggle the debug drawing mode of HUD layout areas on/off. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1533` |
| barotrauma | `interactdebugdraw\|debugdrawinteract` | client | interactdebugdraw — Toggle the debug drawing mode of item interaction ranges on/off. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1539` |
| barotrauma | `itemcomponentdocumentation` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3293` |
| barotrauma | `jointscale` | client | Define the jointscale for the controlled character. Provide id or name if you want to target another character. Note: the changes are not saved! | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3876` |
| barotrauma | `limbscale` | client | Define the limbscale for the controlled character. Provide id or name if you want to target another character. Note: the changes are not saved! | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3853` |
| barotrauma | `listachievements` | client | listachievements — Lists all achievement identifiers, names, descriptions, and their current Steam status (Locked/Unlocked). | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2613` |
| barotrauma | `listcloudfiles` | client | Lists all of your files on the Steam Cloud. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1144` |
| barotrauma | `listcontainertags` | client | Lists all container tags on the submarine. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2932` |
| barotrauma | `listicons` | client | List all supported font icons. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1372` |
| barotrauma | `listspamfilters` | client | Lists filters that are in the global spam filter. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2762` |
| barotrauma | `loadanimation` | client | Loads an animation variation by name for the controlled character. The animation file has to be in the correct animations folder. Note: the changes are not sav… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3969` |
| barotrauma | `loadtexts` | client | loadtexts [sourcefile] [destinationfile] — Loads all lines of text from a given .txt file and inserts them sequientially into the elements of an xml file. If t… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3060` |
| barotrauma | `loadwearable` | client | Force select certain variant for the selected character. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:4026` |
| barotrauma | `mainmenu\|menu` | client | mainmenu/menu — Go to the main menu. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:448` |
| barotrauma | `messagebox\|guimessagebox` | client | messagebox [header] [msg] [default/ingame] — Creates a message box. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1361` |
| barotrauma | `mirror` | client | Mirror the currently controlled character. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3019` |
| barotrauma | `msg` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:900` |
| barotrauma | `multiclienttestmode` | client | Makes the client enable some special logic (such as using a client-specific folder for downloads) to prevent conflicts between multiple clients on the same mac… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3511` |
| barotrauma | `multiplylights` | client | Multiplies the colors of all the static lights in the sub with the given Vector4 value (for example, 1,1,1,0.5). | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1031` |
| barotrauma | `mute` | client | mute [name] — Prevent the client from speaking to anyone through the voice chat. Using this command requires a permission from the server host. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1643` |
| barotrauma | `pause` | client | Toggles the pause state when playing offline | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:4213` |
| barotrauma | `playovervc` | client | Plays a sound over voice chat. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3409` |
| barotrauma | `printproperties` | client | Goes through the currently collected property list for missing localizations and writes them to a file. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3446` |
| barotrauma | `printreceivertransfers` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2825` |
| barotrauma | `quickstart` | client | Starts a singleplayer sandbox | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:553` |
| barotrauma | `ragdollscale` | client | Rescale the ragdoll of the controlled character. Provide id or name if you want to target another character. Note: the changes are not saved! | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3899` |
| barotrauma | `readycheck` | client | Commence a ready check in multiplayer. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:707` |
| barotrauma | `recreateragdoll` | client | Recreate the ragdoll of the controlled character. Provide id or name if you want to target another character. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3923` |
| barotrauma | `refreshrect` | client | Updates the dimensions of the selected items to match the ones defined in the prefab. Applied only in the subeditor. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2975` |
| barotrauma | `reloadcontentfile` | client | reloadcontentfile [filepath] — Reloads a specific content xml file during runtime. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:671` |
| barotrauma | `reloadcorepackage` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3519` |
| barotrauma | `reloadpackage` | client | reloapackage [name] — reloads a content package. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3545` |
| barotrauma | `reloadsprite\|reloadsprites` | client | Reloads the sprites of the selected item(s)/structure(s) (hovering over or selecting in the subeditor) or the controlled character. Can also reload sprites by … | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:4046` |
| barotrauma | `reloadwearables` | client | Reloads the sprites of all limbs and wearable sprites (clothing) of the controlled character. Provide id or name if you want to target another character. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:4015` |
| barotrauma | `removefromcloud` | client | Removes a file from Steam Cloud. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1155` |
| barotrauma | `resetachievement` | client | resetachievement [identifier] — Clears (locks) the specified Steam achievement for testing. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2703` |
| barotrauma | `resetall` | client | Reset all items and structures to prefabs. Only applicable in the subeditor. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1182` |
| barotrauma | `resetentitiesbyidentifier` | client | resetentitiesbyidentifier [tag/identifier] — Reset items and structures with the given tag/identifier to prefabs. Only applicable in the subeditor. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1204` |
| barotrauma | `resetgameanalyticsconsent` | client | Reset whether you've given your consent for the game to send statistics to GameAnalytics. After executing the command, the game should ask for your consent aga… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:396` |
| barotrauma | `resetragdoll` | client | Reset the ragdoll of the controlled character (and all of the same species). Provide species name if you want to target another character. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3935` |
| barotrauma | `resetselected` | client | Reset selected items and structures to prefabs. Only applicable in the subeditor. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1249` |
| barotrauma | `savebinds` | client | savebinds — Writes current keybinds into the config file. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:785` |
| barotrauma | `say` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:898` |
| barotrauma | `sendrawpacket` | client | sendrawpacket [data] — Send a string of hex values as raw binary data to the server | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3822` |
| barotrauma | `setcurrentlocationtype` | client | setcurrentlocationtype [location type] — Change the type of the current location. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3793` |
| barotrauma | `setentityproperties` | client | setentityproperties [property name] [value] — In the sub editor, sets the value of some property on all selected items/structures. In-game, sets the value on t… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2021` |
| barotrauma | `setfreecamspeed` | client | setfreecamspeed [speed] — Set the camera movement speed when not controlling a character. Defaults to 1. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2535` |
| barotrauma | `setmaxplayers\|maxplayers` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:902` |
| barotrauma | `setpassword\|password` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:904` |
| barotrauma | `setplanthealth` | client | setplanthealth [value] — Sets the health of the selected plant in sub editor. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2786` |
| barotrauma | `setsalary` | client | setsalary [0-100] [character/default] — Sets the salary of a certain character or the default salary to a percentage. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:712` |
| barotrauma | `setsteamtimelinegamemode` | client | setsteamtimelinegamemode [gamemode] — Sets the Steam timeline gamemode to the specified value. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1068` |
| barotrauma | `settainted` | client | settainted [true/false] — Sets tainted effect on hovered genetic material. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:520` |
| barotrauma | `shake` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:936` |
| barotrauma | `showballastflorasprite` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2819` |
| barotrauma | `showitemxml` | client | showitemxml [item] — Shows the XML configuration of an item in the console and copies it to the clipboard. Useful for debugging variants that partially overrid… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2567` |
| barotrauma | `showperf` | client | showperf — Toggle performance statistics on/off. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1509` |
| barotrauma | `showsolditems` | client | showsolditems [filter (no-defined/only-min/only-max/name — pattern)] [Include stores (true/false)] [Sold only (true/false)] [limit (number)] [Hide store overri… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.ShowSoldItems.cs:13` |
| barotrauma | `spamchatmessages` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2830` |
| barotrauma | `spawnallitems` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2865` |
| barotrauma | `spawnsub` | client | spawnsub [subname] [is thalamus] — Spawn a submarine at the position of the cursor | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:4150` |
| barotrauma | `spreadsheetexport` | client | Export items in format recognized by the spreadsheet importer. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:819` |
| barotrauma | `startdedicatedserver` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3586` |
| barotrauma | `startlocalmptestsession` | client | startlocalmptestsession [(optional) number of clients, defaults to 2] — starts a new mp test session with multiple clients connected to local dedicated server | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3992` |
| barotrauma | `steamnetdebug` | client | steamnetdebug — Toggles Steamworks networking debug logging. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:702` |
| barotrauma | `steamtimelinetest` | client | steamtimelinetest — Test the Steamworks timeline feature. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1054` |
| barotrauma | `togglegrid` | client | Toggle visual snap grid in sub editor. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:813` |
| barotrauma | `togglescreenshake` | client | togglescreenshake — Toggle the "screen shake effect" caused by explosions, submarine collisions etc. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1514` |
| barotrauma | `togglesimplecharacterphysics` | client | togglesimplecharacterphysics — When enabled, all characters are forced to stay in the "simple physics" mode in which their ragdoll is disabled and only the mai… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1520` |
| barotrauma | `togglespoofeventmanagerid` | client | togglespoofeventmanagerid — Forces the client to report the last received event ID as always being 1, making the server believe the client is always behind. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:800` |
| barotrauma | `traitorlist` | client | — | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:906` |
| barotrauma | `unban` | client | unban [name] — Unban a specific client. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3731` |
| barotrauma | `unbanaddress` | client | unbanaddress [endpoint] — Unban a specific endpoint. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3738` |
| barotrauma | `unbindkey` | client | unbindkey [key] — Unbinds a command. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:759` |
| barotrauma | `unlockachievement` | client | unlockachievement [identifier] — Unlocks the specified achievement. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2692` |
| barotrauma | `unmute` | client | unmute [name] — Allow the client to speak to anyone through the voice chat. Using this command requires a permission from the server host. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:1653` |
| barotrauma | `updatetextfile` | client | updatetextfile [sourcefile] [destinationfile] — Inserts all the xml elements that are only present in the source file into the destination file. Can be used to… | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3100` |
| barotrauma | `waterparams` | client | waterparams [distortionscalex] [distortionscaley] [distortionstrengthx] [distortionstrengthy] [bluramount] — default 0.5 0.5 0.5 0.5 1 | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:2896` |
| barotrauma | `wikiimage_character` | client | Save an image of the currently controlled character with a transparent background. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:824` |
| barotrauma | `wikiimage_sub` | client | Save an image of the main submarine with a transparent background. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:837` |
| barotrauma | `writetocsv\|xmltocsv` | client | Writes the default language (English) to a .csv file. | `Barotrauma/BarotraumaClient/ClientSource/DebugConsole.cs:3424` |
| barotrauma | `clientlist` | server | clientlist — List all the clients connected to the server. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1053` |
| barotrauma | `debugjobassignment` | server | debugjobassignment — Shows information about how jobs were assigned for the most recent round. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1174` |
| barotrauma | `enablecheats` | server | enablecheats — Enables cheat commands and disables Steam achievements during this play session. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1074` |
| barotrauma | `endgame\|endround\|end` | server | end/endgame/endround — End the current round. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1445` |
| barotrauma | `entitydata` | server | — | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1451` |
| barotrauma | `eventdata` | server | — | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1519` |
| barotrauma | `exit\|quit\|close` | server | exit/quit/close — Exit the application. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1258` |
| barotrauma | `forcelocationtypechange` | server | — | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1467` |
| barotrauma | `gamemode` | server | gamemode [name]/[index] — Select the game mode for the next round. The parameter can either be the name or the index number of the game mode (0 = sandbox, 1 = … | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1315` |
| barotrauma | `mission` | server | mission [name] — Select the mission type for the next round. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1366` |
| barotrauma | `msg` | server | msg [message] — Send a chat message with no sender specified. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1282` |
| barotrauma | `multiclienttestmode` | server | Makes the server assign campaign characters based on the name of the client and the character, as opposed to just checking the account ID or address. Useful fo… | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1603` |
| barotrauma | `mute` | server | mute [name] — Prevent the client from speaking through the voice chat. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:969` |
| barotrauma | `printsendertransfers` | server | — | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1462` |
| barotrauma | `randomizeseed` | server | randomizeseed — Toggles level seed randomization on/off. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1309` |
| barotrauma | `readycheck` | server | Commence a ready check. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:2748` |
| barotrauma | `restart\|reset` | server | restart/reset — Close and restart the server. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1247` |
| barotrauma | `say` | server | say [message] — Send a global chat message. When issued through the server command line, displays "HOST" as the sender. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1263` |
| barotrauma | `seed\|levelseed` | server | seed/levelseed — Changes the level seed for the next round. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1304` |
| barotrauma | `sendchatmessage` | server | sendchatmessage [sendername] [message] [type] [r] [g] [b] [a] — Sends a chat message with specified type and color. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:2587` |
| barotrauma | `servermsg` | server | servermsg [message] — Change the message displayed in the server lobby. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1299` |
| barotrauma | `servername` | server | servername [name] — Change the name of the server. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1294` |
| barotrauma | `setmaxplayers\|maxplayers` | server | setmaxplayers [max players] — Sets the maximum player count of the server that's being hosted. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1207` |
| barotrauma | `setpassword\|setserverpassword\|password` | server | setpassword [password] — Changes the password of the server that's being hosted. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1191` |
| barotrauma | `setsalary` | server | setsalary [0-100] [character/default] — Sets the salary of a certain character or the default salary to a percentage. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:2663` |
| barotrauma | `shuttle` | server | shuttle [name] — Select the specified submarine as the respawn shuttle for the next round. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1398` |
| barotrauma | `spamchatmessages` | server | — | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1590` |
| barotrauma | `spamevents` | server | A debug command that creates a ton of entity events. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:2786` |
| barotrauma | `stallfiletransfers` | server | stallfiletransfers [seconds] — A debug command that makes all file transfers take at least the specified duration. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:2803` |
| barotrauma | `startgame\|startround\|start` | server | start/startgame/startround — Start a new round. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1424` |
| barotrauma | `sub\|submarine` | server | submarine [name] — Select the submarine for the next round. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1379` |
| barotrauma | `tags\|taglist` | server | tags — list all the tags used in the game | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:2578` |
| barotrauma | `traitorlist` | server | traitorlist — List all the traitors and their current objectives. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1119` |
| barotrauma | `unban` | server | unban [name] — Unban a specific client. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1683` |
| barotrauma | `unbanaddress\|unbanip` | server | unbanaddress [endpoint] — Unban a specific endpoint. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:1698` |
| barotrauma | `unmute` | server | unmute [name] — Allow the client to speak through the voice chat. | `Barotrauma/BarotraumaServer/ServerSource/DebugConsole.cs:989` |
| barotrauma | `ambientlight` | shared | ambientlight [color] — Change the color of the ambient light in the level. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2613` |
| barotrauma | `autoitemplacerdebug\|outfitdebug` | shared | autoitemplacerdebug — Toggle automatic item placer debug info on/off. The automatically placed items are listed in the debug console at the start of a round. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2399` |
| barotrauma | `autorestart` | shared | autorestart [true/false] — Enable or disable round auto-restart. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:410` |
| barotrauma | `autorestartinterval` | shared | autorestartinterval [seconds] — Set how long the server waits between rounds before automatically starting a new one. If set to 0, autorestart is disabled. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:412` |
| barotrauma | `autorestarttimer` | shared | autorestarttimer [seconds] — Set the current autorestart countdown to the specified value. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:414` |
| barotrauma | `ballastflora` | shared | infectballast [options] — Infect ballasts and control its growth. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2313` |
| barotrauma | `ban` | shared | ban [name] [duration] [reason] — Kick and ban the player from the server. The duration and reason are optional, you will be prompted for them if they're not gi… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:555` |
| barotrauma | `banaddress\|banip` | shared | banaddress [endpoint] [duration] [reason] — Ban the IP address/SteamID from the server. The duration and reason are optional, you will be prompted for them if … | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:593` |
| barotrauma | `banid` | shared | banid [id] [duration] [reason] — Kick and ban the player with the specified client ID from the server. You can see the IDs of the clients using the command "cl… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:575` |
| barotrauma | `botcount` | shared | botcount [x] — Set the number of bots in the crew in multiplayer. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:404` |
| barotrauma | `botspawnmode` | shared | botspawnmode [fill/normal] — Set how bots are spawned in the multiplayer. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:406` |
| barotrauma | `calculatehashes` | shared | calculatehashes [content package name] — Show the MD5 hashes of the files in the selected content package. If the name parameter is omitted, the first content … | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2417` |
| barotrauma | `campaigndestination\|setcampaigndestination` | shared | campaigndestination [index] — Set the location to head towards in the currently active campaign. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2213` |
| barotrauma | `campaigninfo\|campaignstatus` | shared | campaigninfo — Display information about the state of the currently active campaign. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2202` |
| barotrauma | `cleanhulls` | shared | cleanhulls — Cleans all hulls of any dirt or paint. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2045` |
| barotrauma | `control` | shared | control [character name] — Start controlling the specified character (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2607` |
| barotrauma | `crash` | shared | crash — Crashes the game. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1652` |
| barotrauma | `debugai` | shared | Toggle the ai debug mode on/off (works properly only in single player). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2625` |
| barotrauma | `debugdraw` | shared | Toggle the debug drawing mode on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2614` |
| barotrauma | `debugdrawlocalization` | shared | Toggle the localization debug drawing mode on/off (client-only). Colors all text that hasn't been fetched from a localization file magenta, making it easier to… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2616` |
| barotrauma | `debugdrawlos` | shared | Toggle the los debug drawing mode on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2617` |
| barotrauma | `debugevent` | shared | debugevent [identifier] — outputs debug info about a specific event that's currently active. Mainly intended for debugging events in multiplayer: in single pla… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1204` |
| barotrauma | `debugvoip` | shared | Toggle the server writing VOIP into audio files. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2537` |
| barotrauma | `debugwiring` | shared | Toggle the wiring debug mode on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2615` |
| barotrauma | `despawnnow` | shared | despawnnow [character] — Immediately despawns the specified dead character. If the character argument is omitted, all dead characters are despawned. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2167` |
| barotrauma | `devmode` | shared | Toggle the dev mode on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2626` |
| barotrauma | `difficulty\|leveldifficulty` | shared | difficulty [0-100] — Change the level difficulty setting in the server lobby. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2397` |
| barotrauma | `disablecrewai` | shared | disablecrewai — Disable the AI of the NPCs in the crew. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:371` |
| barotrauma | `disableenemyai` | shared | disableenemyai — Disable the AI of the Enemy characters (monsters). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:383` |
| barotrauma | `dumpids` | shared | — | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:787` |
| barotrauma | `dumptofile` | shared | findentityids [filename] — Outputs the contents of the debug console into a text file in the game folder. If the filename argument is omitted, "consoleOutput.t… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:800` |
| barotrauma | `enablecrewai` | shared | enablecrewai — Enable the AI of the NPCs in the crew. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:377` |
| barotrauma | `enableenemyai` | shared | enableenemyai — Enable the AI of the Enemy characters (monsters). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:389` |
| barotrauma | `eventmanager` | shared | eventmanager — Toggle event manager on/off. No new random events are created when the event manager is disabled. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1138` |
| barotrauma | `explosion` | shared | explosion [range] [force] [damage] [structuredamage] [item damage] [emp strength] [ballast flora strength] — Creates an explosion at the position of the cursor. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1500` |
| barotrauma | `fastforward` | shared | fastforward [seconds] — Fast forwards the game by x seconds. Note that large numbers may cause a long freeze. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1603` |
| barotrauma | `fastforwardmap` | shared | fastforwardmap [world steps] — Fast forwards the world map by x steps (progressing the state of the locations, radiation, etc). Only works when the campaign is… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1625` |
| barotrauma | `findentityids` | shared | findentityids [entityname] | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:808` |
| barotrauma | `fire\|editfire` | shared | fire/editfire — Allows putting up fires by left clicking. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1494` |
| barotrauma | `fixhulls\|fixwalls` | shared | fixwalls/fixhulls — Fixes all walls. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2025` |
| barotrauma | `fixitems` | shared | fixitems — Repairs all items and restores them to full condition. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2016` |
| barotrauma | `followsub` | shared | Toggle whether the camera should follow the nearest submarine (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2623` |
| barotrauma | `freecamera\|freecam` | shared | freecam — Detach the camera from the controlled character. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1100` |
| barotrauma | `freeze` | shared | — | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1079` |
| barotrauma | `gameversion\|version` | shared | gameversion — Show the current game version. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1520` |
| barotrauma | `gccollect` | shared | gccollect [generation] — Run the garbage collector. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2519` |
| barotrauma | `gcprint` | shared | gcprint [fullInfo] — Print the garbage collection helper status. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2513` |
| barotrauma | `getcampaignmetadata` | shared | setcampaignmetadata [identifier — Gets the specified campaign metadata value. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1306` |
| barotrauma | `giveaffliction` | shared | giveaffliction [affliction name] [affliction strength] [character name] [limb type] [use relative strength] — Add an affliction to a character. If the name par… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:827` |
| barotrauma | `givecommandperm` | shared | givecommandperm [id/steamid/endpoint/name] — Gives the specified client the permission to use the specified console commands. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:454` |
| barotrauma | `giveexperience` | shared | giveexperience [amount] [character] — Give experience to character. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1459` |
| barotrauma | `giveperm` | shared | giveperm [id/steamid/endpoint/name] — Grants administrative permissions to the specified client. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:418` |
| barotrauma | `giverank` | shared | giverank [id/steamid/endpoint/name] — Assigns a specific rank (= a set of administrative permissions) to the specified client. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:442` |
| barotrauma | `givetalent` | shared | givetalent [talent] [player] — give the talent to the specified character. If the character argument is omitted, the talent is given to the controlled characte… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1380` |
| barotrauma | `give\|giveitem` | shared | give\|giveitem [itemname/itemidentifier] [amount] [condition] [quality] — Spawn an item in the inventory of the controlled character | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:311` |
| barotrauma | `godmode` | shared | godmode [character name] [remove afflictions (true/false)] — Toggle character godmode. Makes the targeted character invulnerable to damage. If the name paramet… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:671` |
| barotrauma | `godmode_mainsub` | shared | godmode_mainsub — Toggle submarine godmode. Makes the main submarine invulnerable to damage. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:693` |
| barotrauma | `growfaster` | shared | growfaster — Sets a multiplier for plant growth speed. Values above 1 speed up, below 1 slow down. Set to 1 for normal growth rates. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:712` |
| barotrauma | `growthdelay` | shared | growthdelay — Sets how long it takes for planters to attempt to advance a plant's growth. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:701` |
| barotrauma | `heal` | shared | heal [character name] [all] — Restore the specified character to full health. If the name parameter is omitted, the controlled character will be healed. By def… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:900` |
| barotrauma | `healme` | shared | healme [all] — Restore controlled character to full health. By default only heals common afflictions such as physical damage and blood loss: use the "all" argu… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:884` |
| barotrauma | `help` | shared | — | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:223` |
| barotrauma | `hidemonsters` | shared | Permanently hides in the character editor all the monsters that haven't been encountered in the game. Use "showmonsters" to undo. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2628` |
| barotrauma | `itemassemblies` | shared | itemassemblies — List all the item assemblies available for spawning. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:280` |
| barotrauma | `items\|itemlist` | shared | itemlist — List all the item prefabs available for spawning. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:275` |
| barotrauma | `kick` | shared | kick [name] — Kick a player out of the server. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:514` |
| barotrauma | `kickid` | shared | kickid [id] — Kick the player with the specified client ID out of the server. You can see the IDs of the clients using the command "clientlist". | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:536` |
| barotrauma | `kill` | shared | kill [character] — Immediately kills the specified character. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2126` |
| barotrauma | `killall` | shared | killall — Immediately kills all characters in the level. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2158` |
| barotrauma | `killdisconnectedtimer` | shared | killdisconnectedtimer [seconds] — Set the time after which disconnect players' characters get automatically killed. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:408` |
| barotrauma | `killmonsters` | shared | killmonsters — Immediately kills all AI-controlled enemies in the level. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2139` |
| barotrauma | `lighting\|lights` | shared | Toggle lighting on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2612` |
| barotrauma | `listcoroutines` | shared | listcoroutines — Lists all coroutines currently running. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2415` |
| barotrauma | `listeditableproperties` | shared | — | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1657` |
| barotrauma | `listlocations\|locations` | shared | listlocations — List all the locations in the level: subs, outposts, ruins, caves. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:659` |
| barotrauma | `listsuitabletreatments` | shared | listsuitabletreatments [character name] — List which items are the most suitable for treating the specified character. Useful for debugging medic AI. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1010` |
| barotrauma | `listtasks` | shared | listtasks — Lists all asynchronous tasks currently in the task pool. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2413` |
| barotrauma | `lock` | shared | lock — Lock movement of the main submarine. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:768` |
| barotrauma | `lockx` | shared | lockx — Lock horizontal movement of the main submarine. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:775` |
| barotrauma | `locky` | shared | locky — Lock vertical movement of the main submarine. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:781` |
| barotrauma | `los` | shared | Toggle the line of sight effect on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2611` |
| barotrauma | `loslightingfreecam` | shared | Toggles line of sight effect, lighting, and enables freecam mode. (client-only) | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2629` |
| barotrauma | `makenugget` | shared | makenugget [character name] — Severs arms and legs of given character at the prosthetic joints | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:973` |
| barotrauma | `maxupgrades` | shared | maxupgrades [category] [prefab] — Maxes out all upgrades or only specific one if given arguments. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2053` |
| barotrauma | `money` | shared | money [amount] [character] — Gives the specified amount of money to the crew when a campaign is active. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2269` |
| barotrauma | `monstersignoreplayer` | shared | Toggle if monsters should ignore the player character (and their equipment) when targeting. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:606` |
| barotrauma | `monstersignoresub` | shared | Toggle if monsters should ignore the player submarines when targeting. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:614` |
| barotrauma | `monstersrestoretargets` | shared | Remove any targeting restrictions from monsters. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:622` |
| barotrauma | `monstertargetingrestrictions` | shared | monstertargetingrestrictions [restrictions] — Set targeting restrictions for all monsters. Supports multiple options comma-separated: 'monsterargetingrestricti… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:630` |
| barotrauma | `netstats` | shared | netstats — Toggles the visibility of the network statistics UI. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:286` |
| barotrauma | `oxygen\|air` | shared | oxygen/air — Replenishes the oxygen levels in every room to 100%. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2118` |
| barotrauma | `power` | shared | power — Immediately powers up the submarine's nuclear reactor. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2103` |
| barotrauma | `ragdoll` | shared | ragdoll [character name] — Force-ragdoll the specified character. If the name parameter is omitted, the controlled character will be ragdolled. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1084` |
| barotrauma | `removecharacter` | shared | removecharacter [character name] — Immediately deletes the specified character. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1684` |
| barotrauma | `replaceitem` | shared | replaceitem [item name (index)] [new item] — Replaces the specified item with another one. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1700` |
| barotrauma | `resetcharacternetstate` | shared | resetcharacternetstate [character name] — A debug-only command that resets a character's network state, intended for diagnosing character syncing issues. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2552` |
| barotrauma | `resetkarma` | shared | resetkarma [client] — Resets the karma value of the specified client to 100. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:493` |
| barotrauma | `respawnnow` | shared | respawnnow — Trigger a respawn immediately if there are any clients waiting to respawn. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:489` |
| barotrauma | `revive` | shared | revive [character name] — Bring the specified character back from the dead. If the name parameter is omitted, the controlled character will be revived. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1040` |
| barotrauma | `revokecommandperm` | shared | revokecommandperm [id/steamid/endpoint/name] — Revokes permission to use the specified console commands from the specified client. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:466` |
| barotrauma | `revokeperm` | shared | revokeperm [id/steamid/endpoint/name] — Revokes administrative permissions from the specified client. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:430` |
| barotrauma | `setcampaignmetadata` | shared | setcampaignmetadata [identifier] [value] — Sets the specified campaign metadata value. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1279` |
| barotrauma | `setclientcharacter` | shared | setclientcharacter [client name] [character name] — Gives the client control of the specified character. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2190` |
| barotrauma | `setdifficulty\|forcedifficulty` | shared | difficulty [0-100]. Leave the parameter empty to disable. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2383` |
| barotrauma | `setkarma` | shared | setkarma [client] [0-100] — Sets the karma of the specified client to the specified value. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:502` |
| barotrauma | `setlocationreputation` | shared | setlocationreputation [value] — Set the reputation in the current location to the specified value. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1957` |
| barotrauma | `setplanthealthvisible` | shared | setplanthealthvisible [0-100] — Sets the relative health of all plants visible on screen to the specified percentage. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:737` |
| barotrauma | `setreputation` | shared | setreputation [faction] [value] — Set the reputation of a cation to the specified value. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1977` |
| barotrauma | `setskill` | shared | setskill [all/identifier] [max/level] [character] — Set your skill level. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1323` |
| barotrauma | `severlimb` | shared | severlimb [character name] [limbtype 1] [limbtype 2] — Severs the joint between the limbs of the specified type. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:914` |
| barotrauma | `showkarma` | shared | showkarma — Show the current karma values of the players. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:491` |
| barotrauma | `showmoney` | shared | showmoney — Shows the amount of money in everyones wallet. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2297` |
| barotrauma | `showmonsters` | shared | Permanently unlocks all the monsters in the character editor. Use "hidemonsters" to undo. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2627` |
| barotrauma | `showperm` | shared | showperm [id/steamid/endpoint/name] — Shows the current administrative permissions of the specified client. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:478` |
| barotrauma | `showreputation` | shared | showreputation — List the current reputation values. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1941` |
| barotrauma | `showseed\|showlevelseed` | shared | showseed — Show the seed of the current level. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1502` |
| barotrauma | `showunloadingplugins` | shared | showunloadingplugins — Prints the list of plugins that are still being unloaded | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2494` |
| barotrauma | `simulatedduplicateschance` | shared | simulatedduplicateschance [duplicateratio] — simulates packet duplication in network messages. For example, a value of 0.1 would mean there's a 10% chance a pa… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2480` |
| barotrauma | `simulatedlatency` | shared | simulatedlatency [minimumlatencyseconds] [randomlatencyseconds] — applies a simulated latency to network messages. Useful for simulating real network condition… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2445` |
| barotrauma | `simulatedlongloadingtime` | shared | simulatedlongloadingtime [minimum loading time] — forces loading a round to take at least the specified amount of seconds. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2539` |
| barotrauma | `simulatedloss` | shared | simulatedloss [lossratio] — applies simulated packet loss to network messages. For example, a value of 0.1 would mean 10% of the packets are dropped. Useful fo… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2466` |
| barotrauma | `skipeventcooldown` | shared | skipeventcooldown — Skips the currently active event cooldown and triggers pending monster spawns immediately. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2308` |
| barotrauma | `spawnitem` | shared | spawnitem [itemname/itemidentifier] [cursor/inventory/cargo/random/[name]] [amount] [condition] [quality] — Spawn an item at the position of the cursor, in the… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:354` |
| barotrauma | `spawnnpc` | shared | spawnnpc [any/npcsetidentifier] [npcidentifier] [near/inside/outside/cursor] [team (0-3)] [add to crew (true/false)] — Spawns an pre-configured NPC at a random… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:341` |
| barotrauma | `spawn\|spawncharacter` | shared | spawn [creaturename/jobname] [near/inside/outside/cursor] [team] [add to crew (true/false)] [name] — Spawn a creature at a random spawnpoint (use the second pa… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:292` |
| barotrauma | `startgchelper` | shared | startgchelper — Start the garbage collection helper. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2505` |
| barotrauma | `startitems\|startitemset` | shared | start item set identifier | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2594` |
| barotrauma | `startwhenclientsready` | shared | startwhenclientsready [true/false] — Enable or disable automatically starting the round when clients are ready to start. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:416` |
| barotrauma | `storeinfo` | shared | — | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2562` |
| barotrauma | `teleportcharacter\|teleport` | shared | teleport [character name] [location] — Teleport the specified character to a location , or the position of the cursor if location is omitted. If the name param… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:595` |
| barotrauma | `teleportsub` | shared | teleportsub [start/end/endoutpost/cursor] [submarine_team] — Teleport the submarine to the position of the cursor, or the start or end of the level. The 'endou… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1525` |
| barotrauma | `testlevel` | shared | testlevel [seed] — generates a levels and checks whether there are any errors or exceptions. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1788` |
| barotrauma | `testlevels` | shared | testlevels [amount] — generates levels and checks whether there are any errors or exceptions. If the amount argument is omitted, the command will keep testing … | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1775` |
| barotrauma | `testmap` | shared | testmap [seed] — generates a campaign map and checks whether there are any errors or exceptions. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1764` |
| barotrauma | `testmaps` | shared | testmaps [amount] — generates campaign maps and checks whether there are any errors or exceptions. If the amount argument is omitted, the command will keep tes… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1751` |
| barotrauma | `toggleaitargets\|aitargets` | shared | Toggle the visibility of AI targets (= targets that enemies can detect and attack/escape from) (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2624` |
| barotrauma | `togglecampaignteleport` | shared | Toggle on/off teleportation between campaign locations by double clicking on the campaign map. Hold alt to immediately teleport to and load the selected locati… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2258` |
| barotrauma | `togglecharacternames` | shared | Toggle the names hovering above characters on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2622` |
| barotrauma | `togglehud\|hud` | shared | Toggle the character HUD (inventories, icons, buttons, etc) on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2619` |
| barotrauma | `toggleitemhighlights` | shared | Toggle the item highlight effect on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2621` |
| barotrauma | `togglekarma` | shared | togglekarma — Toggle the karma system on/off. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:492` |
| barotrauma | `togglekarmatestmode` | shared | togglekarmatestmode — Toggle the karma test mode on/off. When test mode is enabled, clients get notified when their karma value changes (including the reason f… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:512` |
| barotrauma | `toggleupperhud` | shared | Toggle the upper part of the ingame HUD (chatbox, crewmanager) on/off (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2620` |
| barotrauma | `togglevoicechatfilters` | shared | Toggle the radio/muffle filters in the voice chat (client-only). | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2618` |
| barotrauma | `triggerevent` | shared | triggerevent [identifier] — Trigger an event based on identifier. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1147` |
| barotrauma | `triggertraitorevent\|starttraitoreventimmediately` | shared | triggertraitorevent [eventidentifier] — Skip the initial delay of the traitor events and start one immediately. You can optionally specify which event to start… | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:395` |
| barotrauma | `unlockmission` | shared | unlockmission [identifier/tag] — Unlocks a mission in a random adjacent level. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1246` |
| barotrauma | `unlocktalents` | shared | unlocktalents [all/[jobname]] [character] — give the specified character all the talents of the specified class | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1413` |
| barotrauma | `verboselogging` | shared | verboselogging — Toggle verbose console logging on/off. When on, additional debug information is written to the debug console. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:2405` |
| barotrauma | `waterphysicsparams` | shared | waterphysicsparams [stiffness] [spread] [damping] — defaults 0.02, 0.05, 0.05 | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1740` |
| barotrauma | `water\|editwater` | shared | water/editwater — Toggle water editing. Allows adding water into rooms by holding the left mouse button and removing it by holding the right mouse button. | `Barotrauma/BarotraumaShared/SharedSource/DebugConsole.cs:1374` |
| luacs | `cl_lua` | client | cl_lua — cl_lua: Runs a string on the client. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:100` |
| luacs | `cl_reloadlua\|cl_reloadcs\|cl_reloadluacs` | client | cl_reloadlua\|cl_reloadcs\|cl_reloadluacs — Re-initializes the LuaCs environment. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:95` |
| luacs | `cl_toggleluadebug` | client | cl_toggleluadebug — Toggles the MoonSharp Debug Server. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:118` |
| luacs | `lua` | server | lua — lua: Runs a string. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:133` |
| luacs | `reloadlua\|reloadcs\|reloadluacs` | server | reloadlua\|reloadcs\|reloadluacs — Re-initializes the LuaCs environment. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:139` |
| luacs | `toggleluadebug` | server | toggleluadebug — Toggles the MoonSharp Debug Server. | `SharedProject/SharedSource/LuaCs/_Services/LuaScriptManagementService.cs:144` |
| luacs | `cfg_getvalue` | shared | cfg_getvalue — cfg_getvalue [Content Package] [InternalName] [ValueString]: gets a config value. | `SharedProject/SharedSource/LuaCs/_Services/ConfigService.cs:181` |
| luacs | `cfg_setprofile` | shared | cfg_setprofile — cfg_setprofile [ContentPackage] [InternalProfileName] | `SharedProject/SharedSource/LuaCs/_Services/ConfigService.cs:275` |
| luacs | `cfg_setvalue` | shared | cfg_setvalue — cfg_setvalue [Content Package] [InternalName] [ValueString]: sets a config. | `SharedProject/SharedSource/LuaCs/_Services/ConfigService.cs:216` |
| luacs | `plugin_forcerungc` | shared | plugin_forcerungc — Forces the GC to run | `SharedProject/SharedSource/LuaCs/_Services/PluginManagementService.cs:272` |
| luacs | `pms_getxmlname` | shared | pms_getxmlname — Gets the XML encoded name for the given package, as used in localization. | `SharedProject/SharedSource/LuaCs/_Services/PackageManagementService.cs:67` |
