import os
from typing import List, Dict, Optional
from pydantic import BaseModel
from openai import OpenAI
from dotenv import load_dotenv
import pandas as pd
from concurrent.futures import ThreadPoolExecutor

# Load environment variables
load_dotenv()
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

class DrugResponse(BaseModel):
    drug: str
    target: str
    predicted_response: str  # Sensitive/Resistant/Intermediate
    confidence: float  # 0-1
    evidence: List[str]
    contraindications: Optional[List[str]] = None
    dosing_considerations: Optional[str] = None

class TreatmentRecommendation(BaseModel):
    drug: str
    category: str  # Targeted therapy, Chemotherapy, Immunotherapy, etc.
    mechanism_of_action: str
    evidence_level: str  # FDA-approved, Clinical trial, Preclinical
    supporting_variants: List[str]
    confidence_score: float
    potential_side_effects: List[str]
    monitoring_recommendations: List[str]

class TreatmentRecommender:
    def __init__(self):
        self.drug_db = pd.read_csv("data/drug_reference.csv")
        self.system_prompt = """
        You are an oncologist specializing in precision medicine. Recommend treatments based on:
        1. Genomic alterations and molecular phenotype
        2. FDA-approved indications
        3. Clinical trial evidence
        4. Patient-specific factors
        
        Provide evidence-based recommendations with confidence scores.
        Consider drug interactions and contraindications.
        """

    def recommend_treatments(self, genomic_data: Dict, clinical_context: Dict) -> List[TreatmentRecommendation]:
        prompt = f"""
        Recommend treatments based on the following data:

        Patient Clinical Context:
        - Age: {clinical_context.get('age')}
        - Sex: {clinical_context.get('sex')}
        - Diagnosis: {clinical_context.get('diagnosis')}
        - Stage: {clinical_context.get('stage')}
        - Prior Treatments: {', '.join(clinical_context.get('prior_treatments', [])) or 'None'}
        - Comorbidities: {', '.join(clinical_context.get('comorbidities', [])) or 'None'}

        Genomic Findings:
        {json.dumps(genomic_data, indent=2)}

        Provide recommendations in JSON format with:
        - drug: Name of drug
        - category: Drug class
        - mechanism_of_action: How it works
        - evidence_level: FDA-approved, Clinical trial, etc.
        - supporting_variants: List of relevant variants
        - confidence_score: 0-1
        - potential_side_effects: List
        - monitoring_recommendations: List
        """

        response = client.chat.completions.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            response_format={"type": "json_object"}
        )

        result = json.loads(response.choices[0].message.content)
        return [TreatmentRecommendation(**rec) for rec in result.get("recommendations", [])]

    def predict_drug_responses(self, variants: List[Dict]) -> List[DrugResponse]:
        with ThreadPoolExecutor(max_workers=3) as executor:
            responses = list(executor.map(self._predict_single_drug_response, variants))
        return responses

    def _predict_single_drug_response(self, variant: Dict) -> DrugResponse:
        prompt = f"""
        Predict drug responses based on variant:
        {json.dumps(variant, indent=2)}

        Return JSON with:
        - drug: Drug name
        - target: Molecular target
        - predicted_response: Sensitive/Resistant/Intermediate
        - confidence: 0-1
        - evidence: List of evidence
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

        return DrugResponse(**json.loads(response.choices[0].message.content))

    def generate_treatment_report(self, recommendations: List[TreatmentRecommendation]) -> str:
        report = """
        # Precision Oncology Treatment Recommendations
        
        ## Top Recommendations
        """

        # Sort by confidence score
        top_recommendations = sorted(
            recommendations, 
            key=lambda x: x.confidence_score, 
            reverse=True
        )[:5]

        for rec in top_recommendations:
            report += f"""
        ### {rec.drug} ({rec.category})
        **Mechanism**: {rec.mechanism_of_action}  
        **Evidence Level**: {rec.evidence_level}  
        **Confidence**: {rec.confidence_score:.0%}  
        **Supporting Variants**: {', '.join(rec.supporting_variants) or 'N/A'}  
        **Potential Side Effects**: {', '.join(rec.potential_side_effects)}  
        **Monitoring**: {', '.join(rec.monitoring_recommendations)}  
        """

        return report

if __name__ == "__main__":
    recommender = TreatmentRecommender()
    
    example_genomic_data = {
        "variants": [
            {
                "gene": "EGFR",
                "protein_change": "L858R",
                "clinical_significance": "Pathogenic",
                "variant_type": "SNV"
            }
        ],
        "molecular_phenotype": {
            "pathway_activations": [
                {
                    "pathway": "EGFR signaling",
                    "activation_score": 0.95
                }
            ]
        }
    }
    
    example_clinical_context = {
        "age": 62,
        "sex": "Male",
        "diagnosis": "Non-small cell lung cancer",
        "stage": "IV",
        "prior_treatments": ["Carboplatin/Pemetrexed"]
    }
    
    recommendations = recommender.recommend_treatments(
        example_genomic_data,
        example_clinical_context
    )
    
    for rec in recommendations:
        print(json.dumps(rec.dict(), indent=2))