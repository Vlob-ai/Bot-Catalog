"""Optional offline, CPU-only review. No writes to the gallery."""
import argparse, csv, os, re
from pathlib import Path
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', CUDA_VISIBLE_DEVICES='')
import torch
from transformers import AutoTokenizer
from gliclass import GLiClassModel, ZeroShotClassificationPipeline

# Require corroboration in the same public sentence. Review before adopting.
evidence = {
 'Grumpy': r'grump\w*|irritab\w*|grouch\w*|surly|cranky|ill.tempered|scowl\w*|sullen|bad mood|gruff|short.tempered',
 'Wholesome': r'wholesome|cozy|cosy|gentle|kind.hearted|sweet|cudd\w*|kindness|comfort\w*|heartwarm\w*|loving|caring',
 'Playful': r'playful|teas\w*|prank\w*|mischie\w*|flirt\w*|joke\w*|silly|antics',
 'Obsessive': r'obsess\w*|yandere|possessive|stalk\w*|jealous\w*',
 'Lonely': r'lonel\w*|alone|isolated|solitude|outcast',
 'Protective': r'protect\w*|defend\w*|guard\w*|keeps? you safe|bodyguard|shield\w*|rescues?|saved you',
 'Dangerous': r'danger\w*|deadly|lethal|kill\w*|murder\w*|assassin|merciless',
 'Boss': r'boss|ceo|supervisor|executive|manager|company president|employer',
 'Warrior': r'warrior|sword\w*|fighter|mercenary|knight|soldier|gladiator|champion|battle\w*',
 'Royalty': r'prince\w*|king|queen|royal\w*|emperor|empress|throne',
 'Teacher': r'teach\w*|professor|tutor\w*|instructor|mentor',
 'Magician': r'mage|witch\w*|wizard|sorcer\w*|spellcaster|enchantress',
 'Cowboy': r'cowboy|ranch\w*|wrangler|gunslinger|cattle|rodeo',
 'Hero': r'hero\w*|superhero\w*|saves? the world|vigilante',
 'Marriage': r'wife|husband|spouse|marri\w*|wedding|bride|groom',
 'Roommates': r'roommate\w*|flatmate\w*|housemate\w*|share\w* (?:a|an|your) (?:home|apartment|room)',
 'Family': r'sister|brother|father|mother|mum|mom|dad|family|daughter|son|siblings?',
 'Friends': r'friend\w*|pals?|besties?',
 'Rivals': r'rival\w*|enem\w*|nemesis|adversar\w*|compete\w*',
 'Fake dating': r'fake|pretend\w*|posing as|make.believe|for appearances',
 'Slow burn': r'slow\w*|gradual\w*|over time|little by little',
 'Workplace': r'office|job|workplace|co.worker|colleague\w*|boss|ceo|employee|intern|corporate',
 'Adventure': r'adventur\w*|journey|quest|expedition|dungeon\w*|explor\w*',
 'Transformation': r'turn\w* into|became|transform\w*|shapeshift\w*|become\w*|change\w* forms?',
 'Survival': r'surviv\w*|apocalyp\w*|last day|stranded|stay alive|escape\w*',
}
def public_text(path):
    head,_,bio=path.read_text(encoding='utf-8-sig').partition('\n\n')
    fields=dict(line.split(':',1) for line in head.splitlines())
    return '. '.join(s.strip().rstrip('.') for s in (fields['name'],fields['hook'],bio) if s.strip())

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--bots',type=Path,default=Path(__file__).resolve().parent/'bots')
    parser.add_argument('--minimum',type=float,default=0.5)
    args=parser.parse_args()
    torch.set_num_threads(6)
    model=str(args.model.resolve(strict=True))
    pipe=ZeroShotClassificationPipeline(GLiClassModel.from_pretrained(model,local_files_only=True).float().eval(),
        AutoTokenizer.from_pretrained(model,local_files_only=True),device='cpu',progress_bar=False)
    paths=sorted(args.bots.glob('*.md'))
    documents=[public_text(p) for p in paths]
    with args.output.open('x',newline='',encoding='utf-8') as fp, torch.inference_mode():
        writer=csv.writer(fp)
        writer.writerow(['slug','tag','confidence','public evidence'])
        for i in range(0,len(paths),8):
            texts=documents[i:i+8]
            for path,text,rows in zip(paths[i:],texts,pipe(texts,list(evidence),threshold=args.minimum)):
                for row in rows:
                    tag=row['label']
                    reason=next((s for s in re.split(r'(?<=[.!?])\s+',text)
                        if re.search(r'\b(?:'+evidence[tag]+r')\b',s,re.I)),None)
                    if reason: writer.writerow([path.stem,tag,round(row['score'],5),reason])
            fp.flush()
if __name__=='__main__':main()
