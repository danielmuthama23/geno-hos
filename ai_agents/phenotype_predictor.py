import os
import json
from typing import List, Dict
from pydantic import BaseModel
from openai import OpenAI
from dotenv import load_dotenv
import pandas as pd

# Load environment variables
load_dotenv()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

class PathwayActivation(BaseModel):
    pathway: str
    activation_score: float  # 0-1
    involved_genes: List[str]
    drugs_targeting_pathway: List[str]

class DrugResponsePrediction(BaseModel):
    drug: str
    predicted_response: str  # Sensitive/Resistant/Intermediate
    confidence: float  # 0-1
    biomarkers: List[str]
    evidence_level: str  # FDA-approved, Clinical trial, Preclinical

class DiseaseRisk(BaseModel):
    condition: str
    risk_score: float  # 0-1
    contributing_variants: List[str]
    recommended_surveillance: str

class MolecularPhenotype(BaseModel):
    pathway_activations: List[PathwayActivation]
    drug_response_predictions: List[DrugResponsePrediction]
    disease_risks: List[DiseaseRisk]

class PhenotypePredictor:
    def __init__(self):
        self.pathway_db = pd.read_csv("data/pathway_reference.csv")
        self.drug_db = pd.read_csv("data/drug_reference.csv")
        self.system_prompt = """
        You are a molecular pathologist predicting phenotypic consequences of genomic alterations.
        Consider:
        1. Pathway activations/inhibitions
        2. Drug response predictions
        3. Disease risks
        4. Biological processes affected
        
        Provide quantitative scores (0-1) for each prediction.
        """

    def predict_phenotype(self, genomic_data: Dict) -> MolecularPhenotype:
        prompt = f"""
        Predict molecular phenotype from genomic data:
        {json.dumps(genomic_data, indent=2)}

        Return JSON with:
        - pathway_activations: List of pathways with activation scores
        - drug_response_predictions: List of drug responses
        - disease_risks: List of disease risks
        
        For pathways include involved genes and targeting drugs.
        For drug responses include confidence and biomarkers.
        For disease risks include contributing variants and surveillance.
        """

        response = client.chat.completions.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": prompt}
            ],
            temperature=0.2,
            response_format={"type": "json_object"}
        )

        result = json.loads(response.choices[0].message.content)
        return MolecularPhenotype(**result)

    def predict_pathway_activations(self, variants: List[Dict]) -> List[PathwayActivation]:
        variant_genes = {v['gene'] for v in variants if 'gene' in v}
        
        # Get relevant pathways from reference database
        relevant_pathways = self.pathway_db[
            self.pathway_db['genes'].apply(
                lambda x: any(gene in x.split(',') for gene in variant_genes)
            )
        ].to_dict('records')

        prompt = f"""
        Calculate pathway activation scores based on these variants:
        {json.dumps(variants, indent=2)}

        For these pathways:
        {json.dumps(relevant_pathways, indent=2)}

        Return JSON with pathway activations including:
        - pathway: Pathway name
        - activation_score: 0-1
        - involved_genes: List
        - drugs_targeting_pathway: List
        """

        response = client.chat.completions.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": prompt}
            ],
            temperature=0.1,
            response_format={"type": "json_object"}
        )

        result = json.loads(response.choices[0].message.content)
        return [PathwayActivation(**pa) for pa in result.get("pathway_activations", [])]

    def generate_phenotype_report(self, phenotype: MolecularPhenotype) -> str:
        report = """
        # Molecular Phenotype Report
        
        ## Pathway Activations
        """

        # Sort pathways by activation score
        sorted_pathways = sorted(
            phenotype.pathway_activations,
            key=lambda x: x.activation_score,
            reverse=True
        )

        for pathway in sorted_pathways:
            report += f"""
        ### {pathway.pathway} (Score: {pathway.activation_score:.2f})
        **Genes**: {', '.join(pathway.involved_genes)}  
        **Targeting Drugs**: {', '.join(pathway.drugs_targeting_pathway) or 'None identified'}
        """

        report += """
        ## Drug Response Predictions
        """

        # Sort drug responses by confidence
        sorted_drugs = sorted(
            phenotype.drug_response_predictions,
            key=lambda x: x.confidence,
            reverse=True
        )

        for drug in sorted_drugs:
            report += f"""
        ### {drug.drug} ({drug.predicted_response}, Confidence: {drug.confidence:.2f})
        **Biomarkers**: {', '.join(drug.biomarkers)}  
        **Evidence Level**: {drug.evidence_level}
        """

        report += """
        ## Disease Risks
        """

        # Sort disease risks by score
        sorted_risks = sorted(
            phenotype.disease_risks,
            key=lambda x: x.risk_score,
            reverse=True
        )

        for risk in sorted_risks:
            report += f"""
        ### {risk.condition} (Risk Score: {risk.risk_score:.2f})
        **Contributing Variants**: {', '.join(risk.contributing_variants)}  
        **Recommended Surveillance**: {risk.recommended_surveillance}
        """

        return report

if __name__ == "__main__":
    predictor = PhenotypePredictor()
    
    example_genomic_data = {
        "variants": [
            {
                "gene": "BRCA1",
                "protein_change": "C61G",
                "clinical_significance": "Pathogenic",
                "variant_type": "SNV"
            },
            {
                "gene": "TP53",
                "protein_change": "R175H",
                "clinical_significance": "Pathogenic",
                "variant_type": "SNV"
            }
        ],
        "cnvs": [
            {
                "gene": "MYC",
                "type": "Amplification",
                "copy_number": 8
            }
        ]
    }
    
    phenotype = predictor.predict_phenotype(example_genomic_data)
    print(phenotype.json(indent=2))
    
    report = predictor.generate_phenotype_report(phenotype)
    print(report)