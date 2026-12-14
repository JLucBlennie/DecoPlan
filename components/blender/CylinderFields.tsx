// Volume, pression et composition d'un bloc.
import type { CylinderForm } from '../../store/useBlenderStore';
import NumberStepper from '../ui/NumberStepper';

type Props = { value: CylinderForm; onChange: (patch: Partial<CylinderForm>) => void };

export default function CylinderFields({ value, onChange }: Props) {
    return (
        <>
            <NumberStepper label="Volume" unit="L" min={1} max={100} value={value.volumeL}
                onChange={volumeL => onChange({ volumeL })} />
            <NumberStepper label="Pression" unit="bar" step={10} min={0} max={350} value={value.pressureBar}
                onChange={pressureBar => onChange({ pressureBar })} />
            <NumberStepper label="O₂" unit="%" min={0} max={100} value={value.o2}
                onChange={o2 => onChange({ o2, he: Math.min(value.he, 100 - o2) })} />
            <NumberStepper label="He" unit="%" step={5} min={0} max={100} value={value.he}
                onChange={he => onChange({ he, o2: Math.min(value.o2, 100 - he) })} />
        </>
    );
}
