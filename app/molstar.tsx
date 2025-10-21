import { useEffect, createRef, useRef, useState } from "react";
import { createPluginUI } from "molstar/lib/mol-plugin-ui";
import { renderReact18 } from "molstar/lib/mol-plugin-ui/react18";
import { PluginUIContext } from "molstar/lib/mol-plugin-ui/context";

import { PluginConfig } from "molstar/lib/mol-plugin/config";

import {
  DefaultPluginUISpec,
  PluginUISpec,
} from "molstar/lib/mol-plugin-ui/spec";

import { Color } from "molstar/lib/mol-util/color";

import { PluginCommands } from "molstar/lib/mol-plugin/commands";


import { Overpaint } from 'molstar/lib/mol-theme/overpaint';
import { StateTransforms } from "molstar/lib/mol-plugin-state/transforms";
import { Script } from 'molstar/lib/mol-script/script';
import { StructureSelection } from 'molstar/lib/mol-model/structure';

import "molstar/lib/mol-plugin-ui/skin/dark.scss";

import { ColorNames } from "molstar/lib/mol-util/color/names";


import {
  Structure,
  StructureProperties,
  StructureElement
} from "molstar/lib/mol-model/structure";

declare global {
  interface Window {
    molstar?: PluginUIContext;
  }
}

const MySpec: PluginUISpec = {
  ...DefaultPluginUISpec(),
  config: [
    [PluginConfig.VolumeStreaming.Enabled, false],
    [PluginConfig.Viewport.ShowExpand, false],
    [PluginConfig.Viewport.ShowSettings, false],
    [PluginConfig.Viewport.ShowSelectionMode, true],
    [PluginConfig.Viewport.ShowAnimation, false],
    [PluginConfig.Viewport.ShowControls, false],
  ],
  layout: {
    initial: {
      isExpanded: false,
    },
  },
  components: {
    controls: {
      top:  "none", //true ? undefined : "none", // Disable top controls
      bottom: false ? undefined : "none",
      left: false ? undefined : "none",
      right: false ? undefined : "none",
    }
  },
};


export interface MolStarWrapperProps {
  structureUrl?: string;
}

export function MolStarWrapper({
  structureUrl = "",
}: MolStarWrapperProps = {}) {
  const parent = createRef<HTMLDivElement>();
  const plugin = useRef<PluginUIContext | null>(null);
  const structure = useRef<any>(null);
  const components = useRef<any>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const surfaceRef = useRef<any>(null);

  // Initial setup - runs only once
  useEffect(() => {
    async function init() {
      if (!parent.current) return;

      // Create plugin only once
      if (!window.molstar) {
        window.molstar = await createPluginUI({
          target: parent.current,
          spec: MySpec,
          render: renderReact18,
        });
        plugin.current = window.molstar;
      }

      const renderer = plugin.current!.canvas3d!.props.renderer;
      PluginCommands.Canvas3D.SetSettings(plugin.current!, {
        settings: {
          renderer: {
            ...renderer,
            backgroundColor: Color(0x141829),
          },
        },
      });

      const data = await plugin.current!.builders.data.download(
        { url: structureUrl },
        { state: { isGhost: true } }
      );
      const trajectory =
        await plugin.current!.builders.structure.parseTrajectory(data, "mmcif");  //TODO: make format determined by structure url mmcif/pdb

      const model = await plugin.current!.builders.structure.createModel(
        trajectory
      );
      structure.current =
        await plugin.current!.builders.structure.createStructure(model);

      const colorList = [
        Color(0xaeffff),
        Color(0x03ffff),
        Color(0x00d2ff),
        Color(0x0099ff),
        Color(0x034f85),
      ];

      // Add cartoon representation
      await plugin.current!.builders.structure.representation.addRepresentation(
        structure.current,
        {
          type: "cartoon",
          color: "sequence-id",
          colorParams: {
            list: {
              kind: "interpolate",
              colors: colorList,
            },
          },
        }
      );

// structure I wanted to follow:

// const cell = ...; // plugin.state.data.selectQ or component manager or store ref when you create the visual
// const loci = ...; // from the 2nd link
// const bundle = StructureElement.Bundle.fromLoci(loci);
// const params = ...; // from the 1st link
// const update = plugin.build();
// update
//   .to(cell)
//   .apply(OverpaintStructureRepresentation3DFromBundle, params);
// await update.commit();

function getFilteredBundle(layers: Overpaint.BundleLayer[], structure: Structure) {
    const overpaint = Overpaint.ofBundle(layers, structure.root);
    const merged = Overpaint.merge(overpaint);
    return Overpaint.filter(merged, structure) as Overpaint<StructureElement.Loci>;
} 

const cell = plugin.current?.managers.structure.hierarchy.current.structures[0]?.cell.obj?.data;
if (!cell) return;   
const seq_id = 100;
            const sel = Script.getStructureSelection(Q => Q.struct.generator.atomGroups({
                'residue-test': Q.core.rel.eq([Q.struct.atomProperty.macromolecular.label_seq_id(), seq_id]),
            }), cell);
const loci = StructureSelection.toLociWithSourceUnits(sel);

const bundle = StructureElement.Bundle.fromLoci(loci);


const layer = {
            bundle: StructureElement.Bundle.fromLoci(loci),
            color: Color(ColorNames.red),
            clear: true
        };

const filtered = getFilteredBundle([layer], cell);
console.log(filtered);
const update = plugin.current?.build();

if (!update) return;
let ref = plugin.current?.managers.structure.hierarchy.current.structures[0].transform;
if (!ref) return;
update.to(ref).apply(StateTransforms.Representation.OverpaintStructureRepresentation3DFromBundle, Overpaint.toBundle(filtered), { });


await update.commit();

  
   

      setIsInitialized(true);
    }

    init();

    return () => {
      if (window.molstar) {
        window.molstar.dispose();
        window.molstar = undefined;
        plugin.current = null;
        structure.current = null;
        components.current = null;
        surfaceRef.current = null;
      }
    };
  }, []);



  return (
    <div style={{ position: "relative", width: "1000px", height: "500px" }}>
      <div ref={parent} style={{ width: "100%", height: "100%" }} />
    </div>
  );
}
